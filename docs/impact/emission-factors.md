# Authoritative Emission & Fuel Factors: Delhi NCR Modal Shift

## 1. Overview & Citations

The SaansSaathi Commute Simulator evaluates modal shifts using authoritative, versioned emission factors from Indian regulatory and research bodies:
- **CPCB / ARAI (2024):** In-use vehicle emission factors (Particulate Matter PM2.5 and GHG CO2e).
- **TERI (The Energy and Resources Institute):** Urban transport energy consumption and emissions modeling for Delhi NCR.
- **DMRC (Delhi Metro Rail Corporation):** Sustainability reports documenting grid-level per-passenger-km emissions for the mass rapid transit network.

## 2. Baseline Factors Catalog (`CPCB_TERI_2024_v1`)

| Mode | PM2.5 (g/pkm) | CO2 (g/pkm) | Avg Cost (₹/pkm) | Primary Authority Citation |
|---|---|---|---|---|
| **Metro Rail** | 0.0005 | 14.20 | 2.50 | DMRC Sustainability Report & TERI Transit Study 2024 |
| **Electric Bus** | 0.0010 | 18.50 | 1.80 | DTC Electric Fleet Carbon Assessment 2024 |
| **CNG Bus** | 0.0060 | 48.00 | 1.50 | CPCB & ARAI Vehicular Emission Baseline |
| **Petrol Car** | 0.0250 | 142.00 | 8.50 | ARAI Emission Factors / MoPNG Fuel Index |
| **Diesel Car** | 0.0450 | 155.00 | 7.80 | ARAI / CPCB Real Driving Emissions Baseline |
| **CNG Car** | 0.0120 | 105.00 | 5.20 | TERI Urban Mobility Emissions Report |
| **Petrol Two-Wheeler** | 0.0350 | 42.00 | 2.60 | CPCB Two-Wheeler In-Use Emissions Study |
| **Electric Two-Wheeler** | 0.0008 | 12.00 | 0.60 | BEE Electric Vehicle Life Cycle Assessment |
| **CNG Auto-Rickshaw** | 0.0180 | 68.00 | 4.50 | TERI Delhi Paratransit Emission Profile |
| **Active (Bicycle/Walking)**| 0.0000 | 0.00 | 0.00 | Zero Direct Emissions Active Transport |

## 3. Mathematical Equations
$$\text{Annual Distance } D_{\text{annual}} = d_{\text{trip}} \times n_{\text{trips/week}} \times 50\ \text{weeks/year}$$
$$\Delta\text{CO}_2\ (\text{kg/year}) = \frac{D_{\text{annual}} \times (\text{EF}_{\text{CO2, baseline}} - \text{EF}_{\text{CO2, alternative}})}{1000}$$
$$\Delta\text{PM}_{2.5}\ (\text{g/year}) = D_{\text{annual}} \times (\text{EF}_{\text{PM2.5, baseline}} - \text{EF}_{\text{PM2.5, alternative}})$$
$$\Delta\text{Cost}\ (₹/\text{year}) = D_{\text{annual}} \times (\text{Cost}_{\text{baseline}} - \text{Cost}_{\text{alternative}})$$
