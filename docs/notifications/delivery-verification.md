# Notification Delivery & Anti-Fatigue Verification

**Document Reference:** `docs/notifications/delivery-verification.md`  
**Scope:** Phase 13 Notification Engine & Alert Fatigue Safeguards

---

## 1. Anti-Fatigue Architecture

Alert fatigue is the primary cause of users abandoning environmental warning applications. SaansSaathi implements four strict deterministic safeguards:

1. **Quiet Hours Enforcement**:
   - Default window: 10:00 PM to 6:30 AM (configurable per household).
   - Overnight wrap-around support: Correctly handles quiet hour ranges spanning across midnight.
   - Safety Exception: Critical emergency alerts (`severity = 'emergency'`) bypass quiet hours.

2. **Deduplication Cooldown**:
   - Configurable minimum interval between alerts for the same category (default: 180 minutes).
   - If an alert of identical severity and category was dispatched within the cooldown window, the event is recorded in audit logs but suppressed from user notification trays.

3. **Severity Thresholding**:
   - Respects user-configured `min_severity_level` (`info`, `moderate`, `high`, `urgent`, `emergency`).
   - Alerts with severity lower than the household preference are suppressed.

4. **In-App & Email Channel Decoupling**:
   - In-app notification delivery is governed by `in_app_enabled` flag.
   - Email dispatch is governed by `email_enabled` flag.

---

## 2. Weekly Report Calculation Integrity

Weekly reports summarize household clean air actions over a 7-day period.

- **Monitored Days**: Computed from distinct `plan_date` records within the week, not assumed to be 7.
- **Inversion Avoidance Hours**: Computed from actual completed and rescheduled `activity_events` whose time ranges fell within morning or evening inversion windows.
- **CO2e Avoided (kg)**: Computed from verified public transport and cycling trips recorded in `impact_estimates` using TERI vehicular emission factors.
- **Zero Fabrication**: When no actions were logged, the report honestly displays 0.0 kg CO2e avoided and 0 hours avoided, with a call to action to log activities.
