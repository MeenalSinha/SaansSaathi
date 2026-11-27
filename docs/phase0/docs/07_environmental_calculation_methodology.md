# 07 — Environmental Calculation Methodology

**Version:** 1.0 · **Date:** 25 November 2026

This document defines what SaansSaathi may calculate, the inputs required, the assumptions that must be exposed, and the claims that must not be made. Formula implementations and tests are later-phase work.

## 1. National AQI — observation-led approach

### 1.1 Preferred source

When a valid official CPCB AQI value is available for the relevant station and timestamp, display it as an **official reported AQI** with source and timestamp. Do not silently recompute and overwrite it.

### 1.2 Independent calculation requirements

An independently calculated Indian AQI may be shown only when:

- The official CPCB method and applicable breakpoints are implemented from the current source document.
- At least three pollutants have valid data, including at least PM2.5 or PM10.
- Minimum data availability requirements are satisfied: the CPCB description specifies 16 hours of data for sub-index calculation.
- Correct averaging periods are used: 24-hour averages for most pollutants, with 8-hour averages for CO and O3 as described by CPCB.
- The correct pollutant-specific sub-index is calculated and the maximum valid sub-index is selected as overall AQI.
- Units, rounding, pollutant limits and edge conditions are tested against authoritative examples.

CPCB describes eight AQI pollutants: PM10, PM2.5, NO2, SO2, CO, O3, NH3 and Pb. Categories are Good (0–50), Satisfactory (51–100), Moderate (101–200), Poor (201–300), Very Poor (301–400) and Severe (401–500) [S02][S03].

### 1.3 Linear sub-index interpolation

For an input pollutant concentration `Cp` within a valid concentration breakpoint interval `[BLO, BHI]`, corresponding to AQI interval `[ILO, IHI]`:

`Ip = ((IHI - ILO) / (BHI - BLO)) × (Cp - BLO) + ILO`

Overall Indian AQI is the highest valid pollutant sub-index, subject to the full CPCB input and averaging requirements. Breakpoint tables must be stored as a reviewed, versioned configuration, not guessed or embedded in UI code.

### 1.4 What must not be done

- Do not average pollutant concentrations into an AQI.
- Do not calculate an AQI with fewer than the required pollutants or insufficient time coverage.
- Do not infer 24-hour averages from instantaneous data.
- Do not relabel Open-Meteo European/US AQI as Indian National AQI.
- Do not assign a neighbourhood-level AQI from a faraway station without showing station identity/distance and measurement limitations.
- Do not treat missing data as zero.

## 2. Forecast interpretation

Forecast concentration is labelled **model forecast**, including model/provider and valid time. Forecasts can support relative scheduling decisions but are uncertain and are not direct readings of personal or street-level exposure.

When there are multiple forecast points, recommendations should state the comparison interval and freshness. Do not label a forecast hour "safe"; use relative terms such as "comparatively lower forecast concentration" and maintain relevant caution for vulnerable groups.

## 3. Outdoor exposure-time proxy

For hourly forecast concentration values `Cᵢ` in µg/m³ and duration `Δtᵢ` in hours:

`Exposure-time proxy = Σ(Cᵢ × Δtᵢ)`

Unit: `µg·h/m³`.

This is a simplified concentration-time proxy. It is **not** inhaled dose, personal exposure, deposition, a clinical risk score or a prediction of health outcome. It does not account for breathing rate, exertion, indoor/outdoor micro-environments, mask fit, filtration, body characteristics or movement between locations.

Comparison must use the same pollutant, units, time basis and compatible data quality. If a schedule interval lacks forecast data, report a partial comparison or withhold the numeric result; do not fill gaps with invented values. Display inputs, interval and limitation adjacent to the result.

## 4. Room volume and clean-air delivery sizing

If room dimensions are known:

`Room volume (m³) = length (m) × width (m) × height (m)`

For a user-selected target air-change rate `ACH` (per hour):

`Indicative clean-air delivery requirement (m³/h) = room volume (m³) × target ACH (h⁻¹)`

This is an indicative sizing calculation, not a universal medical or regulatory recommendation. Present ACH as a configurable assumption, explain that achieved performance depends on placement, room leakage, filter condition, noise/usage and device rating, and advise checking the manufacturer's verified CADR and instructions.

If a purifier's stated CADR is available, show a comparison against the selected target. Do not claim a measured reduction in indoor PM2.5 without a suitable indoor sensor and measurement protocol. Source control and appropriate ventilation remain important; avoid recommending ozone-generating purifiers [S06].

## 5. Transport emissions estimate

### 5.1 General rule

Only provide a numerical estimate when the factor is source-backed, current enough for the stated purpose, versioned, geographically appropriate and expressed using a system boundary compatible with the calculation.

### 5.2 Fuel vehicle approach

For a user-provided or well-sourced vehicle fuel efficiency `E` in km/L and travel distance `D` in km:

`Fuel used (L) = D / E`

`Estimated emissions (kg CO₂e) = fuel used (L) × emission factor (kg CO₂e/L)`

Define whether the factor covers tailpipe CO2 only, well-to-wheel CO2e or another boundary. Do not compare it to a public-transit factor with a different boundary as though the values were directly equivalent.

### 5.3 Public transit and electric mobility

A passenger-km factor may be used only when the factor is explicitly stated per passenger-km and reflects a documented occupancy/allocation method. If estimating electricity-related emissions, use a traceable energy intensity and a suitably current electricity grid emissions factor, and declare whether vehicle manufacturing/infrastructure is included. The CEA source and India GHG Program material are references to investigate, not pre-approved factor values [S14].

### 5.4 Comparison requirements

Show distance, frequency, occupancy, fuel/mode, factor source, factor version, system boundary and assumptions. Do not infer a precise local PM2.5 reduction from a CO2e savings calculation. A change in transport behaviour can contribute to lower emissions, but local ambient concentration depends on many sources and meteorological conditions.

## 6. Cost comparison

For a fuel-based trip, estimated fuel cost may be calculated from fuel quantity × user-entered or source-backed fuel price. Clearly state price date and region if sourced externally. For public transport, use a user-entered fare or a verified transit fare source; do not fabricate ticket prices. Exclude unverified parking, tolls or maintenance from savings unless separately entered/sourced.

## 7. Recommendation thresholds

- Use CPCB category boundaries and official health advisories, not invented AQI categories [S03][S06].
- Prefer official health advisories for vulnerable groups.
- Weather or wind variables must not be used alone as a pollutant concentration predictor.
- GRAP stages are regional governance measures and must be reported only from current official CAQM notices/schedules. The app must not infer an active GRAP stage solely from one local reading; check official active orders and forecast context [S07][S08].
- The recommendation engine must express uncertainty when source coverage or forecast quality is limited.

## 8. Versioning and reproducibility

Persist with each result:

- `methodology_version`.
- input snapshot/forecast IDs.
- factor/breakpoint version.
- parameters, units and averaging periods.
- time zone and calculation timestamp.
- assumptions and warnings.

Unit tests must cover boundary values, missing data, invalid units, negative values, rounding, timezone transitions, partial intervals and provider changes. Reference test vectors must be sourced from official methodology documents; synthetic fixtures may be used only in tests and labelled as fixtures.
