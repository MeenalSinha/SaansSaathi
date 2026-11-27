# Environmental Data Quality Methodology

## Quality Control Rules
Per Source S01 (CPCB / data.gov.in guidance), raw live CAAQMS telemetry represents unvalidated field-instrument readings that may contain calibration spikes, telemetry drops, or instrument anomalies.

### 1. Physical Sanity Thresholds
Readings outside plausible physical limits are marked with `quality_status = QualityStatus.SUSPECT` rather than silently modified:
- **PM2.5:** 0.0 to 1500.0 µg/m³
- **PM10:** 0.0 to 2500.0 µg/m³
- **NO2:** 0.0 to 1000.0 µg/m³
- **SO2:** 0.0 to 2000.0 µg/m³
- **CO:** 0.0 to 100.0 mg/m³
- **O3:** 0.0 to 1200.0 µg/m³
- **NH3:** 0.0 to 2500.0 µg/m³
- **Pb:** 0.0 to 50.0 µg/m³

### 2. Legitimate Zero Handling
Numeric parsing ensures that legitimate zero values (`0.0`) are preserved and not skipped by truthiness checks. Missing or unmonitored parameters remain `None`.

### 3. Single-Station Observation Isolation
If the client falls back to city records, it clusters records strictly by physical station name. Readings from different stations are never mixed into a single composite observation.
