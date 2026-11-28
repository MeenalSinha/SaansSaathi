# Notification Engine Architecture & Anti-Fatigue Design

## 1. Overview
The SaansSaathi Smart Notification Engine delivers timely, context-aware air quality alerts, scheduled morning/evening briefings, and weekly aggregated progress summaries to urban households across Delhi NCR. To preserve user trust and avoid notification numbness (especially during the 4-month severe winter smog season), the engine implements rigorous anti-fatigue safeguards.

## 2. Anti-Fatigue Safeguards
1. **Quiet Hours Isolation:**
   - Household-configurable sleep periods (default: 22:00 to 07:00).
   - Overnight time range evaluation handles crossing midnight (`start > end`).
   - Routine alerts and briefings are queued or suppressed during quiet hours.
2. **Critical Safety Override:**
   - Severe public health emergencies (NAQI > 400, CPCB GRAP Stage IV emergency directives, severe temperature inversion spikes) bypass quiet hours **only** if the household has enabled `severe_override_quiet_hours` (enabled by default for safety).
3. **Cooldown Windowing (4 Hours Minimum):**
   - High-frequency oscillations in hourly station observations do not trigger repetitive notifications.
   - Identical event types for the same household are rate-limited to a 4-hour cooldown period.
4. **Multichannel Delivery Strategy:**
   - **In-App Inbox:** Always enabled, audit-trailed, supports unread filtering and deep links.
   - **Email Digest:** Opt-in morning/evening summaries.
   - **Web Push:** Push notifications for critical threshold breaches.
   - **WhatsApp:** Opt-in advisory digests.

## 3. Database Schema & RLS
- `notification_preferences`: 1:1 per household, stores quiet hours, channels, and severity threshold. Row-Level Security ensures households can only view and update their own preferences.
- `notification_events`: Immutable notification history, unread flag, read timestamp, payload metadata.
- `weekly_household_reports`: Persisted weekly summaries capturing exposure avoidance and sustainability gains.
- Anonymous (`anon`) role access is revoked on all tables.
