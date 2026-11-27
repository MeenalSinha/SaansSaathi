# 08 — Security, Privacy & Responsible-Use Requirements

**Version:** 1.0 · **Date:** 25 November 2026

## 1. Security objectives

- Protect household and account information from unauthorized access.
- Minimize collection of precise location and sensitive family context.
- Keep provider and model credentials server-side.
- Ensure AI tools cannot bypass authorization or perform arbitrary actions.
- Make environmental data provenance, freshness and uncertainty visible.
- Avoid presenting general environmental advice as diagnosis or treatment.

## 2. Data classification

| Class | Examples | Handling |
|---|---|---|
| Public | Published AQI category definitions, public forecast metadata | May be shown with attribution |
| Operational | Provider timestamps, station identifiers, error codes | Internal access; redact where required |
| Personal | Account ID, preferences, household membership | Authenticated, least privilege, RLS |
| Sensitive/contextual | Precise location, health-related user text, children's circumstances | Avoid or minimize; purpose-specific access, retention and consent |
| Secrets | Gemini key, database service role, API credentials | Secret manager only; never client-visible or logged |

## 3. Identity and authorization

- Use Supabase Auth or an equivalently reviewed identity provider.
- Verify JWT signature, issuer, audience and expiry on FastAPI.
- Derive the current user identity from verified claims, never from a user-supplied `user_id` field.
- Check household membership and role on every read and write.
- Enforce RLS for exposed tables and explicit API-level ownership checks.
- Test that one household cannot read/update/delete another household's data.
- Protect account recovery and session revocation paths.
- Avoid storing passwords or handling raw credentials directly in application tables.

Supabase guidance requires RLS for exposed tables and warns that service-role keys bypass RLS [S12][S13].

## 4. Application and API security

- Validate inputs with Pydantic and frontend schemas; server validation is authoritative.
- Apply per-user and per-IP rate limits to login, geocoding, AI and expensive operations.
- Set request size and response size limits.
- Use parameterized queries/ORM; prohibit string-concatenated SQL.
- Configure restrictive CORS for known production origins.
- Use secure cookies/headers as appropriate; review CSRF for cookie-authenticated writes.
- Apply content security policy and standard security headers.
- Escape untrusted text in UI; render Markdown with an allowlist/sanitizer.
- Avoid arbitrary URL fetches and SSRF-prone provider proxy endpoints.
- Use timeouts, bounded retries and concurrency limits.
- Pin and scan dependencies; rotate credentials; maintain secret inventory.
- Separate development, test, staging and production credentials and projects.

## 5. Location privacy

- Manual locality selection is the default.
- Browser geolocation permission is optional and requested only when a feature needs it.
- Store locality and rounded coordinates by default; do not persist raw precise coordinates in the MVP.
- Do not collect exact home/work addresses or continuous location trails.
- If precise location is later enabled, state purpose, duration, sharing, retention and deletion in plain language, and collect affirmative consent.
- Do not send exact coordinates to Gemini when locality-level context is sufficient.
- Strip coordinates and personal identifiers from routine logs and analytics.

## 6. Household and child privacy

- No child accounts, names, exact ages, school names or individual profiles in MVP.
- Store only coarse groups (e.g. child/older adult present) when useful to tailor generic advice.
- Do not ask users to enter diagnoses or medication details.
- Use non-identifying, household-level schedule information.
- Keep family member-specific explanations generic and avoid claims about an individual's medical risk.

## 7. DPDP planning

India's DPDP Act, 2023 and Digital Personal Data Protection Rules, 2025 were published with staged commencement dates. The November 2025 Gazette notifications specify different effective dates for different provisions; this package does not interpret legal applicability to a particular launch [S10].

Engineering baseline regardless of commencement timing:

- Publish a clear privacy notice and purposes before collecting personal data.
- Collect only necessary data.
- Provide appropriate notice/consent and withdrawal controls where required.
- Define grievance/contact handling and data-principal request workflows.
- Establish retention, deletion and breach response procedures.
- Review processor/vendor terms and cross-border processing.
- Obtain qualified Indian legal review before public release; do not treat this document as legal advice.

## 8. GenAI safety and data handling

- Use only relevant minimal context in prompts.
- Do not include secrets, raw auth tokens, precise location or unnecessary personal identifiers.
- Treat user input, retrieved documents and community reports as untrusted prompt content.
- Use allowlisted typed function calls; no arbitrary SQL, shell or general web fetch tool.
- All calculation tools are deterministic; AI may explain, summarize or ask questions but cannot alter outputs.
- Require source IDs and timestamp references for environment-related claims.
- Validate model output against a strict schema and deterministic tool results.
- Filter unsafe health claims and unsupported numeric values.
- Keep a deterministic fallback when LLM call fails.
- Rate-limit and cap tokens/cost per user and per day.
- Review current Gemini data handling and terms before launch [S11].

## 9. Health communication boundary

SaansSaathi provides general environmental decision support and public-health information. It does not:

- diagnose asthma, COPD, heart disease or other conditions;
- estimate an individual's clinical risk;
- prescribe medication or change treatment;
- replace a medical professional or emergency service;
- guarantee that an activity or time window is safe.

Use cautious language: "consider", "may help reduce avoidable exposure", "comparatively lower forecast concentration". Avoid alarmist language and certainty beyond the data. For acute symptoms or emergency concerns, direct users to appropriate local medical care/emergency services, without attempting diagnosis.

Follow current NCDC/MoHFW guidance for vulnerable groups, indoor pollution source control, respirator information and air purifier cautions. The 2025 advisory includes guidance against ozone-generating air cleaners and emphasizes correct use and fit for N95/N99 respirators [S06].

## 10. GRAP and public policy messaging

GRAP is an NCR-wide policy response framework. The 2026 revised schedule sets stages against AQI bands, but active implementation is determined by official CAQM actions and forecasts. Do not declare a stage active based only on a locality's app reading. If displayed, cite the official current CAQM order, date and applicability [S07][S08].

## 11. Logging, monitoring and incident response

- Log request IDs, route, latency, provider status and rule/model version.
- Do not log full prompts, full profile records, auth headers, secrets or precise location.
- Redact identifiers and user-generated content where feasible.
- Restrict log access; define retention.
- Alert on repeated auth failures, cross-tenant denial anomalies, provider abuse, AI cost spikes and elevated error rates.
- Maintain credential-rotation and incident-response runbooks.
- Security incidents involving personal data require a legally reviewed notification/escalation workflow.

## 12. Threat model (initial)

| Threat | Impact | Controls | Test evidence |
|---|---|---|---|
| Cross-household IDOR | Household data leak | Ownership checks + RLS | Negative integration tests |
| Leaked service-role key | Full database exposure | Secret manager, secret scanning, rotation | CI secret scan + deployment review |
| Prompt injection | Unsupported/unsafe advice or tool misuse | Allowlisted tools, untrusted-input separation, output validation | Red-team prompt suite |
| API abuse/cost exhaustion | Outage or financial loss | Auth, quotas, rate limits, token budgets | Load and rate-limit tests |
| Location overcollection | Privacy harm | Manual locality, rounded coordinates, minimization | Data inventory audit |
| Stale/mislabelled values | Bad decisions | Type/time provenance, freshness gates | Data contract tests |
| Incorrect calculations | Misleading impact | Versioned deterministic formulas | Unit/reference tests |
| Malicious community report (future) | Harassment/misinformation | Moderation, reporting, privacy, anti-abuse | Deferred feature review |
| Dependency vulnerability | Compromise | Pinning, scanning, update policy | CI dependency report |

## 13. Release security gates

- No critical/high unresolved vulnerabilities without approved mitigation.
- No secrets in repository history, frontend bundle or logs.
- RLS policies enabled and tested on all exposed tables.
- Cross-household negative tests pass.
- Privacy notice, retention and deletion process reviewed.
- AI red-team suite passes defined safety acceptance criteria.
- Provider terms and data processing reviewed.
- Incident and credential rotation process documented.
