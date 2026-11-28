# SaansSaathi GenAI Server Tools Catalog

## 1. Read-Only Server Tool Specifications

| Tool Name | Purpose | Data Source |
|---|---|---|
| `get_environment_summary` | Live AQI, prominent pollutant, PM2.5, weather | CPCB Station Observations & Open-Meteo |
| `get_daily_plan` | Diurnal routine schedule & inversion windows | Diurnal Boundary Layer Model & Planner Service |
| `get_indoor_recommendations` | Room profiles, CADR adequacy, source control | AHAM AC-1, EPA, Peer-reviewed studies |
| `estimate_room_cadr` | CADR sizing for specified dimensions | AHAM AC-1 formula ($V \times \text{ACH}$) |
| `get_household_preferences` | Vulnerable members (seniors/kids), commute | Supabase `household_preferences` |
| `compare_exposure_scenarios` | Estimated particulate exposure proxy | Integrated particulate exposure equations |
| `compare_commute_options` | Transit vs motor vehicle exposure & emissions | Delhi Metro / TERI emission factors |

## 2. Deterministic Dual-Path Execution
When Google GenAI API keys are configured, Gemini executes function calls to retrieve structured responses. When keys are unconfigured or offline, the system seamlessly transitions to pattern-matched deterministic tool invocation, ensuring 100% service uptime.
