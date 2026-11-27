# Provider Verification & Architecture

## Overview
SaansSaathi integrates three primary upstream data sources for real-time environmental intelligence in Delhi NCR:
1. **data.gov.in / CPCB (Source S01):** Real-time Continuous Ambient Air Quality Monitoring Station (CAAQMS) pollutant observations.
2. **Open-Meteo Air Quality API (Source S04):** Copernicus Atmospheric Monitoring Service (CAMS) Global atmospheric dispersion models.
3. **Open-Meteo Weather API:** Boundary-layer weather (temperature, relative humidity, wind speed, wind direction, precipitation).

---

## Provider Separation Principles
- **Observations vs Forecasts:** Measured station observations and model-based forecasts are never mixed, averaged, or conflated.
- **Fail-Closed Availability:** If an upstream provider is unconfigured, rate-limited, or unreachable, an explicit `UNAVAILABLE` state is returned. Under no circumstances are dummy readings or synthetic numbers generated.
- **Attribution Preservation:** Official data source attributions are forwarded on every response:
  - CPCB / CAAQMS via data.gov.in (Source S01)
  - Open-Meteo / Copernicus Atmosphere Monitoring Service (CAMS Global)
  - Open-Meteo Weather API
