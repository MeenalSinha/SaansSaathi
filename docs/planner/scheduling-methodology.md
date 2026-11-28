# SaansSaathi — Daily Routine Scheduling Methodology

**Document ID:** `docs/planner/scheduling-methodology.md`  
**Phase:** Phase 7 (AI-Powered Daily Routine Planner)  
**Geographical Focus:** Delhi NCR, India  
**Target Domain:** Diurnal Smog Inversion Curve & Household Exposure Minimization

---

## 1. Atmospheric Boundary Layer & Diurnal Smog Dynamics in Delhi NCR

During the severe winter pollution season (October to February) in Delhi NCR, atmospheric dispersion is heavily governed by planetary boundary layer (PBL) dynamics:

```
Particulate Concentration (µg/m³ PM2.5)
300 |         * *                                   * *
250 |       *     *                               *     *
200 |     *         *                           *         *
150 |   *             *                       *
100 |                   * *               * *
 50 |                       * * * * * * *
    +---+---+---+---+---+---+---+---+---+---+---+---+---+---> Hour (IST)
       02  04  06  08  10  12  14  16  18  20  22  24
              [Morning Peak]     [Midday Minimum]  [Evening Peak]
```

1. **Morning Thermal Inversion (05:00 – 09:00 IST):**  
   Radiative surface cooling at night establishes a shallow nocturnal inversion layer (< 150–200 m). Heavy morning vehicular traffic, idling school buses, and residual night biomass burning pool directly in the breathing zone, causing steep PM2.5 and PM10 spikes (frequently exceeding 250–400 µg/m³).
2. **Convective Boundary Layer Mixing (12:00 – 15:00 IST):**  
   Solar insolation heats the ground surface, eroding the inversion lid and elevating the mixing height to 800–1500 m. Ambient particulate concentrations drop significantly to the diurnal minimum.
3. **Evening Temperature Inversion & Dusk Smoke Trapping (19:00 – 23:00 IST):**  
   Rapid post-sunset radiative cooling re-establishes thermal inversion. Evening commute emissions and domestic cooking / regional biomass plumes are trapped at ground level.

---

## 2. Scheduling Optimization Algorithms

Rather than issuing broad warnings ("stay indoors all day"), the SaansSaathi scheduling engine matches household routines to micro-windows of minimum exposure:

### 2.1 Aerobic Exercise Rescheduling (`RULE_OA_001_v1`)
- **Baseline Inversion Risk:** Running or walking at 06:30 or 07:00 AM results in hyperventilation (tidal volume increases 4–10x) under peak particulate concentrations.
- **Engine Optimization:**
  - If forecasted morning PM2.5 is Poor or higher (> 90 µg/m³), the engine recommends shifting outdoor aerobic exertion to the late morning (10:30–11:30 AM) or midday window (12:00–14:00 PM), or transitioning to indoor workouts with HEPA filtration.
  - **Exposure Reduction Formula:**
    $$\Delta \text{Exposure} = \frac{C_{\text{orig}} - C_{\text{suggested}}}{C_{\text{orig}}} \times 100\%$$
    Shifting from 07:00 (260 µg/m³) to 11:00 (110 µg/m³) yields a ~58% reduction in inhaled particulate dose.

### 2.2 Peak Transit Protection (`RULE_HP_001_v1`)
- **School & Work Commute Windows:** Morning commute (07:30–09:00 AM) coincides with peak inversion smog.
- **Engine Optimization:**
  - Mandates certified BIS IS 9473 N95/FFP2 respirators.
  - Discourages open two-wheelers and auto-rickshaws for vulnerable family members; recommends sealed vehicular cabins in recirculation mode or underground Delhi Metro lines.

### 2.3 Midday Pulse Ventilation (`RULE_VT_001_v1`)
- **Problem:** Completely sealed winter apartments accumulate indoor $CO_2$ (> 1500–2500 ppm), volatile organic compounds (VOCs), and indoor humidity.
- **Engine Optimization:**
  - Identifies the diurnal minimum hour (typically between 12:00 and 14:00 IST).
  - Recommends a structured 15–20 minute cross-ventilation flush of the home when ambient PM2.5 is at its lowest daily level, followed immediately by resealing windows and running HEPA purifiers.

---

## 3. Deterministic Context Hashing

To guarantee reproducibility and auditability, every generated daily plan produces a deterministic SHA-256 fingerprint:

$$H = \text{SHA256}\Big(\text{household\_id} \mathbin{\Vert} \text{plan\_date} \mathbin{\Vert} \text{hourly\_pm25} \mathbin{\Vert} \text{activity\_types}\Big)$$

This fingerprint ensures that plan generations are completely idempotent and traceable to specific environmental forecast runs.
