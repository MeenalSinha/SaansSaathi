# Community Abuse Prevention & Data Integrity
## Anti-Spam Safeguards, Privacy Regex Enforcement & Attack Mitigations

**Version:** 1.0.0  
**Effective Date:** November 28, 2026  
**Phase:** 12 — Community Air Intelligence

---

## 1. Threat Vectors in Crowdsourced Environmental Reporting

Crowdsourced civic tools face three primary threat vectors:
1. **Doxxing and Resident Harassment:** Submitting reports targeting specific neighbors, landlords, or business competitors using exact door numbers or names.
2. **Spam & Flooding Attacks:** Automated or manual script spam generating false pollution events to distort regional air maps.
3. **Sybil & Fake Moderation:** Rogue users attempting to approve malicious reports or reject legitimate civic alerts.

---

## 2. Technical Safeguards & Mitigations

### 2.1 Automated Address Sanitization Regex
The backend strictly executes a multi-pattern regex against `coarse_locality` before persistence:
```python
PRECISE_ADDRESS_PATTERN = re.compile(
    r"\b(flat\s*(?:no|num|#)?\s*\d+[a-z]?|house\s*(?:no|num|#)?\s*\d+[a-z]?|door\s*(?:no|num|#)?\s*\d+[a-z]?|apt\s*(?:no|num|#)?\s*\d+[a-z]?|h\.?\s*no\.?\s*\d+[a-z]?)\b",
    re.IGNORECASE,
)
```
Any report matching these residential tokens is immediately rejected with HTTP 422:
> *"Precise street or house numbers are prohibited to protect resident privacy. Please describe the general neighbourhood, landmark, or intersection instead."*

### 2.2 Rate Limiting per User
Submissions are rate-limited to a maximum of **5 reports per hour per user**. Excessive attempts are rejected, preventing coordinated Denial-of-Service or feed flooding.

### 2.3 Role-Based Moderation Gating
- Only users with verified `moderator` or `admin` roles in the parent group can execute status transitions.
- RLS policies prevent standard members from updating report statuses directly or viewing unapproved submissions from other residents.
