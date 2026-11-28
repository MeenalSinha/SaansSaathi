# Clean Air Delivery Rate (CADR) & Indoor Air Sizing Methodology

## 1. Overview & Regulatory Standards

Air purifier effectiveness cannot be judged simply by filter media claims (e.g. "True HEPA") or manufacturer marketing. Sizing must be evaluated through **Clean Air Delivery Rate (CADR)**, standardized internationally by:

1. **ANSI / AHAM AC-1 (Association of Home Appliance Manufacturers):** Method for Measuring Performance of Portable Household Electric Room Air Cleaners.
2. **US EPA Indoor Air Quality Clean Air Guidelines (EPA 402/F-08/004):** Guide to Air Cleaners in the Home.
3. **IS 9473 / IS 17546 (Bureau of Indian Standards):** Guidelines for air filtration and indoor environmental quality.

## 2. Engineering Calculations

### 2.1 Room Volume ($V$)
For a rectangular room with Length ($L$), Width ($W$), and Ceiling Height ($H$):
$$V = L \times W \times H \quad (\text{m}^3)$$

### 2.2 Air Changes per Hour (ACH)
Air Changes per Hour represents the number of times the total volume of air in a room is passed through the filtration device each hour.
In benign environments, 2.0 to 3.0 ACH may be sufficient. However, during Delhi NCR winter smog (where ambient PM2.5 frequently exceeds $300\ \mu\text{g}/\text{m}^3$), a target rate of **4.0 to 5.0 ACH** is strictly recommended to counteract envelope infiltration.

### 2.3 Required CADR Calculation
$$\text{CADR}_{\text{required}} (\text{m}^3/\text{h}) = V \times \text{ACH}_{\text{target}}$$

To convert to cubic feet per minute (CFM):
$$\text{CADR}_{\text{CFM}} = \frac{\text{CADR}_{\text{m}^3/\text{h}}}{1.69901}$$

### 2.4 Purifier Adequacy Tiers
When a user provides the rated CADR of their current purifier, SaansSaathi computes the effective ACH:
$$\text{ACH}_{\text{effective}} = \frac{\text{CADR}_{\text{purifier}}}{V}$$

The adequacy tier is determined deterministically:
- **Adequate ($\ge 95\%$ of target ACH):** Purifier delivers sufficient clean air turnover on normal/medium speed.
- **Marginal ($70\% - 94\%$ of target ACH):** May achieve acceptable indoor air quality only if operated continuously at maximum turbo fan speed (which increases acoustic noise and power consumption).
- **Undersized ($< 70\%$ of target ACH):** Air turnover is outpaced by envelope infiltration. Additional filtration or room sealing is mandatory.
