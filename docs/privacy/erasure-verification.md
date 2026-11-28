# User Data Erasure Verification (DPDP Act 2023 Section 12)

**Document Reference:** `docs/privacy/erasure-verification.md`  
**Governing Statute:** Digital Personal Data Protection Act 2023 Section 12 (Right to Correction and Erasure)  
**Scope:** Phase 15 Right-to-Erasure Implementation & Safety Architecture

---

## 1. Statutory State Machine

Data erasure executes a deterministic state machine complying with statutory mandates:

```
[User Request]
      │
      ▼
1. Insert request row (status = 'PROCESSING')
      │
      ▼
2. Inspect household memberships
      ├── Sole Owner Household: CASCADE DELETE household & dependent profiles
      └── Shared Household: DELETE membership row only (preserve household for remaining adults)
      │
      ▼
3. Purge user initiative participations
      │
      ▼
4. Revoke consent records (granted = FALSE, revoked_at = NOW)
      │
      ▼
5. Purge recipient notification events
      │
      ▼
6. Update request row (status = 'COMPLETED', completed_at = NOW)
      │
      ▼
7. Append immutable completion record to audit_events (fail_closed = TRUE)
```

---

## 2. Shared Household Safety

A critical safety requirement is preventing accidental data loss for other family members in shared households:
- If a user requests erasure and is the **sole member** of a household, the household and all associated room profiles, daily plans, and commute entries are deleted.
- If other adult members exist in the household, the requesting user's `household_memberships` row is deleted, removing their access and personal association while leaving the household intact for the remaining family members.
