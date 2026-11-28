# Notification Trigger Methodology & NAQI Thresholds

## 1. Trigger Categorization
SaansSaathi classifies alert events into deterministic categories:

| Event Type | Condition / Trigger | Default Severity | Quiet Hours Override |
| :--- | :--- | :--- | :--- |
| `severe_smog_alert` | Observed or predicted NAQI > 400 | `severe` | Yes (if enabled) |
| `inversion_warning` | Rapid boundary-layer collapse & calm winds (< 1 m/s) | `high` | No |
| `grap_stage_transition` | CPCB / CAQM GRAP stage escalation | `high` / `severe` | Yes (Stage IV) |
| `daily_briefing` | Scheduled morning routine (default 07:30) | `low` | No |
| `evening_summary` | Scheduled evening outlook (default 20:00) | `low` | No |
| `weekly_digest` | Monday morning digest of prior week's metrics | `low` | No |

## 2. Inversion Risk Identification
During Delhi NCR winter months (November to February), radiation inversions trap vehicular and biomass emissions within the first 50–100 meters of the atmosphere.
- Triggers are evaluated against hourly boundary layer height forecasts from Open-Meteo and surface wind speeds.
- When an inversion window coincides with household morning walks or outdoor school commute times, an actionable notification suggests shifting routines by 60–90 minutes.

## 3. Cooldown & Deduplication Formula
For any event type $E$ generated for household $H$ at timestamp $T$:
$$\text{AllowNotification} = \neg \exists \, e \in \text{RecentEvents}(H, E) \text{ where } (T - e.\text{created\_at}) < 4 \text{ hours}$$
Unless the severity escalates from a lower tier to `severe`, in which case the escalation takes precedence over cooldown.
