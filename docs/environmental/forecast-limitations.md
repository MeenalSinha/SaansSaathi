# Forecast Limitations & Model Provenance

## Source: Copernicus Atmospheric Monitoring Service (CAMS Global) via Open-Meteo
Hourly air quality forecasts originate from the global atmospheric chemistry model CAMS, retrieved via the Open-Meteo Air Quality API.

## Critical Limitations
1. **Grid Resolution vs Hyperlocal Dispersion:**
   CAMS operates on a global spatial resolution (~0.4° grid, approximately 40 km). While it accurately models regional boundary-layer dynamics, regional dust transport, and stubble burning plumes across the Indo-Gangetic Plain, it does not resolve street-canyon traffic spikes or localized construction emissions.
2. **Instantaneous Spot Forecasts vs Regulatory 24-Hour Averages:**
   Hourly forecast points represent 1-hour spot concentration estimates. They must not be conflated with the CPCB 24-hour National Ambient Air Quality Standard (NAAQS) of 60 µg/m³ for PM2.5. Peak hourly concentrations naturally exceed the 24-hour average during nighttime thermal inversions.
3. **No Synthetic Indian AQI:**
   SaansSaathi strictly refuses to calculate an official CPCB AQI on 1-hour forecast points. Hourly forecast concentrations are presented as raw µg/m³ trends.
4. **Freshness Tracking:**
   Forecast freshness is evaluated against the API fetch timestamp (`forecast_fetched_at`), not the future model simulation timestamp (`valid_at`). If a forecast exceeds its cache TTL (1 hour), it is marked stale.
