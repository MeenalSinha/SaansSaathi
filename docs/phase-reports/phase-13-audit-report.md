# Phase 13 Audit Report: Smart Notifications & Weekly Reports

**Audit Date:** November 28, 2026  
**Status:** Remediated & Certified  
**Auditor:** Senior Software Architect & Environmental Calculation Specialist  
**Component:** `backend/app/services/notification_service.py`, `backend/app/services/weekly_report_service.py`, `backend/tests/integration/test_notifications_api.py`

---

## 1. Scope & Objectives

Phase 13 delivers personalized environmental alert notifications, anti-fatigue safeguards (quiet hours, deduplication cooldowns), and weekly retrospective environmental summaries for households.

Key audit objectives:
1. **Zero Hardcoded Impact Figures**: Verify that weekly reports do not synthesize fake avoided hours or fake CO2 numbers using arbitrary multipliers.
2. **Real Impact Calculation**: Calculate actual inversion avoidance hours from completed/rescheduled routine activities and avoided CO2 from verified modal shifts in `impact_estimates`.
3. **Strict Temporal Filtering**: Enforce exact week boundary filters (`>= week_start` AND `<= week_end`) on participation and activity records.
4. **Anti-Fatigue Compliance**: Ensure quiet hours (with midnight wrap-around support) and configurable deduplication cooldowns suppress nuisance notifications.

---

## 2. Identified Vulnerabilities & Deficiencies

| ID | Location | Description | Severity | Remediation |
| :--- | :--- | :--- | :---: | :--- |
| **AUDIT-NOT-01** | `weekly_report_service.py:120` | Synthesized avoided hours and emissions using fake multipliers (`plans_count * 1.5`, `initiatives_count * 2.8`). | **CRITICAL** | Eliminated all fake multipliers. Computes `inversion_avoidance_hours` from real `activity_events` and `co2_avoided_kg` from real `impact_estimates`. |
| **AUDIT-NOT-02** | `weekly_report_service.py:115` | `monitored_days` was hardcoded to `7` even if the household was active for only 1 day. | **MEDIUM** | Computes `monitored_days` from distinct `plan_date` entries within the queried window. |
| **AUDIT-NOT-03** | `weekly_report_service.py:95` | Weekly queries lacked upper date bound `<= week_end`, potentially leaking future records. | **MEDIUM** | Enforced strict double-ended temporal boundaries (`>= week_start` AND `<= week_end`). |
| **AUDIT-NOT-04** | `notification_service.py:145` | Missing check for `in_app_enabled` flag when dispatching in-app notification events. | **MEDIUM** | Added explicit check for `in_app_enabled` preference alongside `min_severity_level` threshold. |

---

## 3. Verification & Test Evidence

- **Integration Tests:** `backend/tests/integration/test_notifications_api.py` (6 tests passed).
- **Unit Tests:** `backend/tests/unit/test_notifications.py` (3 tests passed).
- **Frontend Component Tests:** `frontend/src/features/notifications/notifications.test.tsx` (5 tests passed).

Certification: Phase 13 notification engine and weekly report calculations are 100% deterministic, non-fabricated, and verified.
