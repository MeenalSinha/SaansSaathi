# User Data Export Verification (DPDP Act 2023 Section 11)

**Document Reference:** `docs/privacy/export-verification.md`  
**Governing Statute:** Digital Personal Data Protection Act 2023 Section 11 (Right to Access and Export)  
**Scope:** Phase 15 User Data Export Architecture & Schema Verification

---

## 1. Export Categories & Completeness

The export engine (`PrivacyService.export_user_data`) extracts all personal, household, and activity data associated with the authenticated user across 15 distinct categories:

1. `user_id`: Unique identifier of the requesting user.
2. `exported_at`: Timestamp of export generation.
3. `households`: Master household records where the user holds membership.
4. `memberships`: User role mappings and permissions within households.
5. `saved_locations`: User-curated locations (Home, Work, School, etc.).
6. `commute_profiles`: Commute modes, distances, and travel windows.
7. `room_profiles`: Indoor room configurations, dimensions, CADR ratings, and purifier specifications.
8. `daily_plans`: Routine schedules generated for the household.
9. `activity_events`: Individual routine activities with completion status.
10. `impact_estimates`: Modal shift logs, exposure avoided metrics, and CO2e avoidance estimates.
11. `community_reports`: Crowdsourced incident reports submitted by the user.
12. `initiative_participations`: Pledges and clean air initiative participation records.
13. `notification_preferences`: Alert thresholds, quiet hours, and channel settings.
14. `notifications`: In-app notification history.
15. `consents`: Explicit consent history (Terms of Service, Privacy Policy, Coarse Location) with timestamps and coarse IP.
16. `privacy_requests`: Auditable history of prior export and erasure requests.

---

## 2. Audit & Storage Preservation

- **Concise Metadata Audit**: When an export is generated, the system creates an auditable record in `privacy_requests` containing high-level metadata (categories exported, record counts) without redundantly storing duplicate copies of the user's exported data in database payload columns.
- **Fail-Closed Audit Logging**: The export event is written to `audit_events` with `fail_closed=True`, ensuring any failure in security audit persistence halts the export.
