# Phase 12 Audit Report: Community Air Intelligence

**Audit Date:** November 28, 2026  
**Status:** Remediated & Certified  
**Auditor:** Senior Security Engineer & Privacy Auditor  
**Component:** `backend/app/services/community_service.py`, `backend/tests/integration/test_community_api.py`, `frontend/src/features/community/`

---

## 1. Scope & Objectives

Phase 12 provides community-level pollution reporting, neighbourhood groups, and collective clean-air action initiatives in Delhi NCR.

Key audit objectives:
1. **Resident Privacy & Anti-Doxxing**: Verify that crowdsourced reports cannot leak exact street addresses, flat/door numbers, Indian telephone numbers, or email addresses.
2. **Anti-Abuse Rate Limiting**: Ensure malicious or compromised accounts cannot flood the community reporting board with false alarms or denial-of-service payloads.
3. **Household Authorization Boundary**: Ensure users can only submit reports, join groups, and pledge initiatives using households they actively belong to.
4. **Moderator Workflow Integrity**: Enforce strict status transitions (`pending_review` $\to$ `approved` / `rejected`).

---

## 2. Identified Vulnerabilities & Deficiencies

| ID | Location | Description | Severity | Remediation |
| :--- | :--- | :--- | :---: | :--- |
| **AUDIT-COM-01** | `community_service.py:225` | Rate limiting was a stub comment without actual database query checks. | **HIGH** | Added real rate-limiting query: checks user's reports in the last 15 minutes; rejects with `ValidationFailedError` if $\ge 3$ reports/15 mins. |
| **AUDIT-COM-02** | `community_service.py:228` | Address validation only checked street numbers; did not scan for Indian mobile numbers, emails, or door/flat numbers. | **HIGH** | Implemented multi-pattern regex scan (`PRECISE_ADDRESS_PATTERN`, `PHONE_NUMBER_PATTERN`, `EMAIL_PATTERN`) over both `coarse_locality` and `description`. |
| **AUDIT-COM-03** | `community_service.py:222` | Users could submit reports associating arbitrary `household_id` without verifying membership. | **HIGH** | Added `_verify_household_membership` check on `create_report`, `join_group`, and `pledge_initiative`. |
| **AUDIT-COM-04** | `community_service.py:380` | `pledge_initiative` did not verify that the target initiative exists or that the user is an active group member. | **MEDIUM** | Verified initiative existence and group membership prior to recording pledge. |
| **AUDIT-COM-05** | `community_service.py:440` | `moderate_report` allowed re-moderating already finalized reports. | **LOW** | Enforced that only reports with status `pending_review` or `flagged` can be approved/rejected. |

---

## 3. Verification & Test Evidence

- **Integration Tests:** `backend/tests/integration/test_community_api.py` (7 tests passed, including rate-limiting and privacy validation).
- **Unit Tests:** `backend/tests/unit/test_community.py` (6 tests passed).
- **Frontend Component Tests:** `frontend/src/features/community/community.test.tsx` (3 tests passed).
- **Database RLS Policies:** RLS tests in `db-tests/tests/rls.test.ts` verify isolation of unapproved reports from public feeds.

Certification: Phase 12 meets all community privacy, rate-limiting, and authorization requirements.
