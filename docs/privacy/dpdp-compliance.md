# SaansSaathi — Privacy Architecture & DPDP Act 2023 Compliance

**Project:** SaansSaathi  
**Document Version:** 1.0.0  
**Date:** November 2026  
**Authoritative Baselines:** Digital Personal Data Protection Act, 2023 (India) & General Data Protection Regulation (GDPR)  
**Geographical Focus:** Delhi NCR, India  

---

## 1. Privacy by Design Foundation

SaansSaathi processes environmental intelligence and household demographic preferences to protect families from dangerous air pollution in Delhi NCR. Privacy is architected into the system from the foundation:

1. **Zero Child Profiling Architecture (Section 9 Compliance):** The platform strictly forbids collecting child names, dates of birth, ages, school information, photos, biometric metrics, or tracking behavioral patterns. Precautionary health guidance operates exclusively on coarse household aggregate flags (`has_children = true`).
2. **Coarse Spatial Resolution:** Residential geographic coordinates are truncated on the client device to 3 decimal places (~110-meter radius). Precise street addresses, house numbers, and door coordinates are never transmitted or stored.
3. **Fail-Closed Isolation:** Relational database schemas enforce PostgreSQL Row-Level Security (RLS) on all user tables with zero public/anonymous access.

---

## 2. Digital Personal Data Protection Act (DPDP) 2023 Compliance Matrix

| DPDP Act Provision | Statutory Requirement | SaansSaathi Technical Implementation | Conformance Status |
| :--- | :--- | :--- | :---: |
| **Section 5: Notice** | Clear, transparent notice detailing personal data processed and specific purpose. | Explicit privacy notices embedded in onboarding flow and settings screen with bilingual English/Hindi explanations. | **COMPLIANT** |
| **Section 6: Consent** | Freely given, specific, informed, and unambiguous consent with itemized purposes. | Consent records captured in `public.consent_records` recording timestamp, IP address, user agent, and purpose ID (`environmental_alerts`, `community_participation`). | **COMPLIANT** |
| **Section 8(6): Breach Notice** | Mandatory breach notification to the Data Protection Board of India and affected users. | Formal Incident Response Plan (`docs/security/incident-response.md`) with automated breach classification and user notification workflows. | **COMPLIANT** |
| **Section 9: Children's Data** | Prohibition on behavioral tracking, targeted advertising, or harmful processing of children's data. | **Zero Child Profiling Policy**: No individual child data collected or stored anywhere in the application. | **COMPLIANT** |
| **Section 11: Right to Access** | Data Principal right to obtain a summary of personal data and processing activities. | `GET /api/v1/privacy/export` endpoint generating a complete, structured JSON export of all household data. | **COMPLIANT** |
| **Section 12: Right to Erasure** | Data Principal right to request erasure and correction of personal data. | `POST /api/v1/privacy/erasure` endpoint executing soft/hard deletion workflows with immutable audit logging. | **COMPLIANT** |

---

## 3. Technical Privacy Capabilities

### 3.1 Consent Management (`public.consent_records`)
- **Schema:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `user_id UUID NOT NULL`
  - `household_id UUID NOT NULL REFERENCES public.households(id)`
  - `purpose_id TEXT NOT NULL` (`analytics`, `environmental_alerts`, `community_reports`, `notifications`)
  - `granted BOOLEAN NOT NULL DEFAULT true`
  - `granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - `revoked_at TIMESTAMPTZ`
  - `ip_address TEXT`
  - `user_agent TEXT`
- **Behavior:** Users can grant, inspect, or revoke consents dynamically via `GET /api/v1/privacy/consents` and `POST /api/v1/privacy/consents`. Revocation immediately disables optional data processing.

### 3.2 Data Portability & Export (`/api/v1/privacy/export`)
- Users can download their complete data package at any time directly from the Account Settings screen.
- The returned export package contains:
  - User identity and account metadata.
  - Household profiles and saved locations (with coordinates rounded).
  - Commute profiles and room filtration profiles.
  - Historical recommendation evaluations and daily activity plans.
  - Community incident reports and initiative participations.
  - Notification preferences and logged consent events.

### 3.3 Data Erasure & Account Deletion (`/api/v1/privacy/erasure`)
- Requests submitted via `POST /api/v1/privacy/erasure` are logged to `public.privacy_requests`.
- Personal identifiers are purged or anonymized across all related tables in accordance with statutory retention boundaries.
- Immutable verification of the erasure event is written to `public.audit_events`.
