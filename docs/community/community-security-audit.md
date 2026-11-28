# Community Security & Abuse Prevention Audit

**Document Reference:** `docs/community/community-security-audit.md`  
**Scope:** Phase 12 Community Air Intelligence Security & Anti-Abuse Architecture  
**Audit Status:** Certified & Verified

---

## 1. Threat Model & Safeguards

The crowdsourced pollution reporting feature was subjected to threat modeling against three primary attack vectors:

### Threat 1: Doxxing & Resident Privacy Leakage
- *Attack Vector*: An attacker submits a pollution report containing an individual resident's exact flat number, phone number, or email address to harass or identify residents.
- *Remediation*: Submissions are scanned through multi-pattern regular expressions:
  - `PRECISE_ADDRESS_PATTERN`: Detects door numbers, flat numbers, plot numbers (`flat 204`, `house 12-b`, `plot 44`).
  - `PHONE_NUMBER_PATTERN`: Detects Indian 10-digit mobile numbers with optional country code (`+91`, `98100XXXXX`).
  - `EMAIL_PATTERN`: Detects valid email structures (`user@domain.com`).
- *Enforcement*: Rejects violating submissions immediately with HTTP 422 `ValidationFailedError`.

### Threat 2: Flooding & False Alarm Denial of Service
- *Attack Vector*: A malicious script rapidly posts fabricated pollution reports to trigger localized panic or spam the community board.
- *Remediation*: Real database-backed rate limiting.
- *Enforcement*: Queries the user's submissions in the last 15 minutes. If $\ge 3$ reports were submitted within the rolling 15-minute window, subsequent submissions are blocked with HTTP 422.

### Threat 3: Unauthorized Household ID Association
- *Attack Vector*: An attacker specifies another household's UUID in the `household_id` payload to forge reports or link unauthorized households to groups.
- *Remediation*: `_verify_household_membership` verifies in `household_memberships` that the authenticated actor belongs to the requested household before accepting reports, group joins, or initiative pledges.

### Threat 4: Moderation Bypass
- *Attack Vector*: An unauthorized user approves their own reports or unmoderated reports appear in public feeds.
- *Remediation*: PostgreSQL Row-Level Security (RLS) ensures only reports with `status = 'approved'` are visible in public queries. Group admins and platform moderators can review `pending_review` rows. Re-moderating finalized reports is strictly prohibited.
