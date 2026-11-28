# SaansSaathi — Security Incident Response & Data Breach Plan

**Project:** SaansSaathi  
**Document Version:** 1.0.0  
**Date:** November 2026  
**Compliance Standard:** DPDP Act 2023 Section 8(6) & ISO/IEC 27035  
**Geographical Focus:** Delhi NCR, India  

---

## 1. Purpose & Scope

This document specifies the standard operating procedures for identifying, triaging, containing, eradicating, and reporting security incidents within the SaansSaathi ecosystem. It covers all production workloads, user demographic data, database records, and external API integrations.

---

## 2. Incident Classification & Severity Levels

| Severity | Definition | Examples | SLA (Triage / Containment) |
| :--- | :--- | :--- | :--- |
| **P1 — Critical** | Immediate threat to data privacy, active data breach, or remote code execution. | Unauthorized exfiltration of household data; compromise of database master credentials; active bypass of PostgreSQL RLS. | 15 mins / 2 hours |
| **P2 — High** | Major security defect or severe service degradation without evidence of exfiltration. | Malfunctioning JWT validation allowing unauthenticated access to cached forecasts; API key compromise. | 1 hour / 6 hours |
| **P3 — Medium** | Isolated security defect or abnormal abuse pattern. | Spam flood on community reports; failure in notification quiet-hours filter; rate limit threshold violation. | 4 hours / 24 hours |
| **P4 — Low** | Non-exploitable hygiene issue or minor configuration error. | Outdated development dependency; informational security alert. | 24 hours / 7 days |

---

## 3. Incident Response Lifecycle

```
+---------------+      +----------------+      +---------------+
| 1. DETECTION  | ---> | 2. TRIAGE &    | ---> | 3. CONTAINMENT|
|  & REPORTING  |      |   ANALYSIS     |      |   & ISOLATION |
+---------------+      +----------------+      +---------------+
                                                       |
+---------------+      +----------------+              |
| 6. POST-MORTEM| <--- | 5. RECOVERY &  | <------------+
|  & REMEDIATION|      |   NOTIFICATION |       4. ERADICATION
+---------------+      +----------------+
```

### 3.1 Phase 1: Detection & Reporting
- Incidents are detected via:
  - Automated anomaly alerts (CloudWatch / Sentry / Supabase log anomaly).
  - Webhook monitoring of failed authentication spikes.
  - User reports submitted via the privacy/support portal.

### 3.2 Phase 2: Triage & Analysis
- Verify incident authenticity and assign Severity (P1–P4).
- Assemble Incident Response Team: Lead Security Architect, Database Administrator, and Engineering Lead.
- Establish secure incident communication channel (isolated from affected infrastructure).

### 3.3 Phase 3: Containment & Isolation
- **Credential Revocation:** Immediately revoke and rotate compromised JWT secrets, API tokens (Gemini, Open-Meteo), or database credentials.
- **Session Termination:** Invalidate active user sessions by revoking refresh tokens in Supabase Auth.
- **Traffic Isolation:** Divert or block malicious IP ranges at edge CDN / reverse proxy layers.

### 3.4 Phase 4: Eradication
- Identify the root vulnerability (code defect, misconfigured RLS policy, or infrastructure weakness).
- Develop, test, and deploy hotfix with automated test verification.
- Re-scan codebase and dependencies with `pip-audit`, `npm audit`, and `scripts/audit_repo.py`.

### 3.5 Phase 5: Recovery & Legal Notification
- **DPDP Act 2023 Mandatory Notification:** In accordance with Section 8(6) of the Digital Personal Data Protection Act 2023, the Data Protection Board of India and all affected Data Principals (users) must be notified in the event of a personal data breach without undue delay.
- Notification content includes:
  - Nature and extent of the incident.
  - Categories of data affected (e.g. household preferences; explicitly noting that zero child biometric/identifying data was involved).
  - Recommended precautionary steps for users.
  - Direct contact details of the Data Protection Officer (DPO).

### 3.6 Phase 6: Post-Incident Review & Root Cause Analysis (RCA)
- Conduct post-mortem review within 72 hours of incident resolution.
- Publish an internal RCA report documenting chronology, root cause, detection gap, and remediation action items.
- Update threat models and automated regression tests to prevent recurrence.

---

## 4. Key Rotation Procedures

1. **Supabase JWT Secret:**
   - Generate high-entropy 256-bit secret.
   - Update backend environment variable `SUPABASE_JWT_SECRET`.
   - Update Supabase project settings.
   - Restart backend microservices.
2. **Gemini API Key:**
   - Generate new key in Google AI Studio console.
   - Update `GEMINI_API_KEY` in production secrets manager.
   - Verify advisor probe via `GET /api/v1/assistant/health`.
   - Deprecate old API key.
