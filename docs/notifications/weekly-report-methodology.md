# Weekly Environmental Report & Exposure Avoidance Methodology

## 1. Objective
The Weekly Household Environmental Report translates abstract hourly air quality readings into concrete household achievements:
1. Hours of peak smog exposure avoided.
2. Mass of CO₂ emissions prevented through sustainable travel.
3. Clean air actions executed across the home and neighborhood.

## 2. Mathematical Formulations

### 2.1 Inversion Risk Hours Shifted
$$\text{HoursAvoided} = \sum_{i=1}^{N} \Delta t_i \cdot \mathbb{I}(\text{ShiftedFromPeakInversion})$$
Where:
- $\Delta t_i$ is the duration of outdoor activity $i$ rescheduled from the morning inversion window (06:00–09:00) to the afternoon ventilation window (12:00–16:00).
- $\mathbb{I}$ is the indicator function confirming the status was updated to `completed` after rescheduling.

### 2.2 Household CO₂ Avoided ($kg\text{ CO}_2e$)
$$\text{CO}_2\text{Avoided} = \sum_{m \in \text{Trips}} d_m \cdot (EF_{\text{baseline}} - EF_{\text{chosen}})$$
Where:
- $d_m$ is trip distance in kilometers.
- $EF_{\text{baseline}}$ is the default single-occupancy petrol car emission factor ($0.192\text{ kg CO}_2/\text{km}$).
- $EF_{\text{chosen}}$ is the emission factor of the chosen transit mode (Delhi Metro: $0.035\text{ kg CO}_2/\text{km}$; Walking/Cycling: $0\text{ kg CO}_2/\text{km}$).

### 2.3 Air Quality Profile
7-day distribution of CPCB NAQI categories for the household's assigned Delhi NCR station:
$$\text{Days} = \{ \text{Good, Satisfactory, Moderate, Poor, Very Poor, Severe} \}$$
Calculated strictly from official temporal observation aggregates without synthetic interpolation.
