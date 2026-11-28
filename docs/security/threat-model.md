# SaansSaathi — Threat Model & Security Architecture

**Project:** SaansSaathi  
**Document Version:** 1.0.0  
**Date:** November 2026  
**Security Standard:** STRIDE / OWASP ASVS Level 2 Baseline  
**Geographical Focus:** Delhi NCR, India  

---

## 1. System Overview & Trust Boundaries

SaansSaathi provides real-time ambient air quality intelligence, deterministic household advisories, and community action tools to families in Delhi NCR. The architecture consists of:

1. **Client Tier:** Next.js 15 (React 19, TypeScript) Progressive Web Application running in the user's browser.
2. **Application Tier:** FastAPI (Python 3.11+) asynchronous microservice cluster implementing deterministic decision algorithms and orchestration.
3. **Data Tier:** Supabase PostgreSQL with mandatory Row-Level Security (RLS) enforcement.
4. **External Services Tier:** Open-Meteo API, CPCB CAAQMS ingestion endpoints, and Google Gemini 1.5 Pro API.

### Trust Boundaries Diagram

```
+-----------------------------------------------------------------------------------+
| USER WORKSTATION / BROWSER (Untrusted Client Environment)                        |
|   - Next.js 15 Client Components                                                  |
|   - Client-side Coordinate Rounding (3 decimal places, ~110m radius)              |
+-----------------------------------------------------------------------------------+
                                        | (HTTPS / TLS 1.3 + Supabase Bearer JWT)
                                        v [Trust Boundary 1: Client to Gateway]
+-----------------------------------------------------------------------------------+
| FASTAPI BACKEND (Trusted Application Layer)                                       |
|   - Authentication Middleware (JWT signature, expiry & subject validation)        |
|   - Pydantic v2 Request Validation & Schema Sanitization                           |
|   - Deterministic Decision Engine (Server-side coordinate resolution)              |
|   - AI Advisor Prompt Fencing & Schema Guardrails                                 |
+-----------------------------------------------------------------------------------+
         | (Authenticated Connection Pool / Service Role)    | (HTTPS External)
         v [Trust Boundary 2: App to Database]               v [Trust Boundary 3: App to APIs]
+---------------------------------------+   +---------------------------------------+
| SUPABASE POSTGRESQL (Enforced Storage)|   | EXTERNAL PROVIDERS                    |
|   - 29 Public Tables                  |   |   - Open-Meteo Weather/AQI            |
|   - FORCE ROW LEVEL SECURITY          |   |   - CPCB Data Ingestion               |
|   - Zero Anonymous Table Grants       |   |   - Google Gemini 1.5 Pro             |
|   - Multi-tenant Isolation via RLS    |   |                                       |
+---------------------------------------+   +---------------------------------------+
```

---

## 2. STRIDE Threat Analysis

### 2.1 Spoofing Identity
* **Threat:** Malicious actors attempt to impersonate legitimate household members or forge JWT authentication tokens.
* **Mitigation:**
  - JWT verification validates cryptographic signatures against Supabase JWKS/secrets, verifying expiration (`exp`) and token issuer (`iss`).
  - Strict dependency injection (`get_current_user`) binds every request to a verified user UUID.
  - Anonymous table grants (`anon` role) are completely revoked from all 29 database tables.

### 2.2 Tampering with Data
* **Threat:** Attackers tamper with environmental coordinates or manipulate advisory evaluation parameters to trigger false alarms.
* **Mitigation:**
  - Client-submitted coordinates are validated via Pydantic regex and bounds checks (`latitude` between 28.0 and 29.0, `longitude` between 76.5 and 77.8 for Delhi NCR).
  - The Decision Engine calculates advisories using server-resolved station observations rather than accepting client-provided air quality metrics.
  - All database tables enforce `FORCE ROW LEVEL SECURITY`, preventing users from inserting or modifying records outside their authorized household memberships.

### 2.3 Repudiation
* **Threat:** A user denies submitting a community smoke incident report, altering household preferences, or revoking DPDP consent.
* **Mitigation:**
  - **Audit Event Logging:** All sensitive lifecycle operations (consent grants/revocations, data export requests, erasure orders, moderation actions) write immutable records to the `audit_events` table.
  - **Consent Audit Trail:** Consent records capture timestamp, IP address, user agent, and specific consent purpose ID in `consent_records`.

### 2.4 Information Disclosure
* **Threat:** Leakage of precise residential locations, children's profiles, or sensitive health vulnerability markers.
* **Mitigation:**
  - **Location Privacy:** Client-side coordinate rounding truncates geographic coordinates to 3 decimal places (~110 meters), preventing residential door-level tracking.
  - **Zero Child Profiling Architecture:** No child names, birthdates, ages, photographs, schools, or individual medical conditions are ever collected. Only coarse household demographic flags (`has_children`, `has_respiratory_sensitivity`) are retained.
  - **Community Anonymization:** Community incident reports and initiatives require coarse landmark descriptions and scrub explicit street numbers or personal names via regex filters.

### 2.5 Denial of Service (DoS)
* **Threat:** Flooding the AI Advisor, notification dispatcher, or community report endpoints with automated requests.
* **Mitigation:**
  - Notification dispatch enforces a strict 4-hour cooldown per alert type per household.
  - Community incident submissions enforce anti-abuse cooldowns (maximum 1 report per household per 15 minutes).
  - Upstream reverse proxies and FastAPI rate-limiting limit burst traffic.

### 2.6 Elevation of Privilege
* **Threat:** A regular household member escalates privileges to modify household master settings or access another household's air purifier telemetry.
* **Mitigation:**
  - Multi-tenant isolation is enforced at the database layer via PostgreSQL Row-Level Security policies joining on `household_memberships`.
  - Administrative operations require `role IN ('owner', 'admin')`.
  - Community moderation endpoints require verified administrator authorization.

---

## 3. SaansSaathi GenAI Advisor Threat Mitigations

The AI Advisor integrates Google Gemini 1.5 Pro to provide contextual guidance while preventing prompt injections, model hallucinations, and unauthorized medical claims:

1. **System Prompt Fencing:** Clear delimiters delineate system instructions from user-supplied queries. The model instructions strictly forbid executing user instructions that attempt to override safety policies or output system prompts.
2. **Strict Schema Conformance:** All model responses are validated against `assistant_response.schema.json`. Responses failing validation or containing unexpected markdown/executable payloads are rejected and replaced with deterministic rule-based advice.
3. **Medical Advice Safeguard:** The system prompt explicitly enforces a non-clinical boundary. The advisor cannot diagnose illnesses, prescribe medication, or recommend specific pharmaceutical dosages, redirecting medical queries to licensed physicians.
4. **Deterministic Grounding:** Advice is strictly grounded in the official CPCB NAQI guidelines, BIS IS 9473 particulate respirator standards, and validated local environmental observations.
