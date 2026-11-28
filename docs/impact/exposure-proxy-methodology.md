# Particulate Exposure Proxy Methodology

## 1. Mathematical Formulation

SaansSaathi calculates human personal exposure through the standard time-integrated micro-environmental equation:
$$\text{Exposure Proxy} = \sum_{i=1}^{N} C_i \cdot \Delta t_i \quad (\mu\text{g}\cdot\text{h}/\text{m}^3)$$

Where:
- $C_i$ is the particulate matter concentration (PM2.5 in $\mu\text{g}/\text{m}^3$) in micro-environment $i$.
- $\Delta t_i$ is the duration spent in micro-environment $i$ in hours.
- $N$ is the number of distinct micro-environments occupied over the assessment period.

The effective Time-Weighted Average (TWA) concentration is:
$$\text{TWA}_{\text{PM2.5}} = \frac{\sum_{i=1}^{N} C_i \cdot \Delta t_i}{\sum_{i=1}^{N} \Delta t_i} \quad (\mu\text{g}/\text{m}^3)$$

## 2. Scientific Disclaimer & Boundaries

> [!IMPORTANT]
> **Environmental Exposure Proxy vs Clinical Dose:**
> This calculation models ambient environmental particulate exposure over time. It does **not** represent an internal biological or clinical dose, nor does it measure individual alveolar deposition or lung spirometry. Individual biological uptake is modified by breathing rates, minute ventilation volumes, nasal filtration, and respiratory health history.

## 3. Micro-Environment Infiltration Ratios

During winter thermal inversions in Delhi NCR, micro-environment concentrations relate to ambient outdoor concentrations ($C_{\text{ambient}}$) by observed infiltration factors:
- **Outdoor Ambient:** $1.00 \times C_{\text{ambient}}$
- **Unsealed, Naturally Ventilated Residential Space:** $0.70 \times C_{\text{ambient}}$
- **Sealed Room with 4.5+ ACH True HEPA Air Purifier:** $0.15 - 0.20 \times C_{\text{ambient}}$
- **Air-Conditioned Underground Metro Rail:** $0.20 - 0.25 \times C_{\text{ambient}}$
- **Open Two-Wheeler / Auto-Rickshaw in Congested Traffic Plume:** $1.20 - 1.50 \times C_{\text{ambient}}$ (due to direct tailpipe proximity)
