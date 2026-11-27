# CPCB Indian National Air Quality Index (NAQI) Calculation Methodology

## Regulatory Framework
Calculations adhere strictly to the Central Pollution Control Board (CPCB) National Air Quality Index framework (Sources S02 and S03):
- **Methodology Version:** `CPCB-NAQI-2014/2026-v1.0`

## Calculation Rules

### 1. Linear Sub-Index Interpolation
For each pollutant concentration $C$, the sub-index $I$ is calculated via:
$$I = \left(\frac{I_{hi} - I_{lo}}{B_{hi} - B_{lo}}\right) \times (C - B_{lo}) + I_{lo}$$
where $[B_{lo}, B_{hi}]$ is the breakpoint range containing $C$, and $[I_{lo}, I_{hi}]$ is the corresponding sub-index category range. The sub-index is rounded to the nearest integer.

### 2. Breakpoint Table
| Category | AQI Range | PM2.5 (24h) | PM10 (24h) | NO2 (24h) | SO2 (24h) | CO (8h, mg/m³) | O3 (8h) | NH3 (24h) | Pb (24h) |
|---|---|---|---|---|---|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 | 0–40 | 0–40 | 0.0–1.0 | 0–50 | 0–200 | 0.0–0.5 |
| Satisfactory | 51–100 | 31–60 | 51–100 | 41–80 | 41–80 | 1.1–2.0 | 51–100 | 201–400 | 0.6–1.0 |
| Moderate | 101–200 | 61–90 | 101–250 | 81–180 | 81–380 | 2.1–10.0 | 101–168 | 401–800 | 1.1–2.0 |
| Poor | 201–300 | 91–120 | 251–350 | 181–280 | 381–800 | 10.1–17.0 | 169–208 | 801–1200 | 2.1–3.0 |
| Very Poor | 301–400 | 121–250 | 351–430 | 281–400 | 801–1600 | 17.1–34.0 | 209–748 | 1201–1800 | 3.1–3.5 |
| Severe | 401–500 | 251–380+ | 431–510+ | 401–500+ | 1601–2000+ | 34.1–50.0+ | 749–1000+ | 1801–2400+ | 3.6–5.0+ |

### 3. CPCB Minimum Criteria
- **At least 3 valid pollutants** must be present.
- **At least one must be PM2.5 or PM10.**
- If criteria are unmet, overall AQI is `None` with `is_insufficient_data = True`.

### 4. Temporal Completeness Requirements
- **24-hour average:** Requires at least 16 hours of monitored readings (>= 66.7%).
- **8-hour average (CO, O3):** Requires at least 6 hours of monitored readings (>= 75%).
- 1-hour spot forecasts are NEVER assigned CPCB NAQI sub-indices or overall AQI.
