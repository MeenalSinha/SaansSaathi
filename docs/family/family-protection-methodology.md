# Family Protection Intelligence Methodology
## Demographic-Specific Air Quality Precautions & Zero Child Profiling

**Document Version:** 1.0.0  
**Effective Date:** November 28, 2026  
**Scope:** SaansSaathi Phase 11 — Family Protection Intelligence

---

## 1. Ethical & Privacy Foundations (Zero Child Profiling)

Urban air pollution in the Indo-Gangetic Plains disproportionately affects vulnerable demographics due to physiological and behavioral factors. However, collecting individual child identities, precise ages, school locations, or medical diagnostics introduces severe digital privacy and safety risks.

SaansSaathi strictly adheres to a **Zero Child Profiling Policy**:

1. **No Personally Identifiable Child Records:** The system records solely coarse, household-level binary presence flags (`has_children`, `has_older_adults`, `has_pregnant_members`, `has_respiratory_sensitivity`).
2. **No Ages, Names, or School Identifiers:** No birthdays, school names, bus routes, or child names are ever solicited, stored, or transmitted.
3. **No Medical Records or Diagnoses:** The system does not ask for clinical histories, diagnostic reports, or prescription details. Guidance is strictly non-diagnostic environmental and behavioral precaution.
4. **Coarse-Group Precautionary Logic:** Recommendations are synthesized based on well-established pediatric and geriatric environmental health literature without tracking individual persons.

---

## 2. Demographic Vulnerability Science

### 2.1 Children and Infants
- **Higher Minute Ventilation:** Children breathe more air per kilogram of body weight compared to adults (higher resting respiratory rate), increasing relative internal dose of inhaled PM2.5.
- **Narrower Airways & Lung Development:** Developing alveolar structures are more susceptible to oxidative stress and persistent airway remodeling.
- **Mouth Breathing & Ground Proximity:** Physical activity during play increases oral inhalation (bypassing nasal filtration) and proximity to ground-level resuspension.
- **Guidance Targets:** Morning commute exposure reduction, outdoor physical activity suspension during peak winter inversions, school transit window sealing, and well-fitted particulate masks (KF94/KN95 small profile).

### 2.2 Older Adults (60+ Years)
- **Pre-existing Cardiopulmonary Vulnerability:** Elevated baseline prevalence of ischemic heart disease, hypertension, and reduced forced expiratory volume.
- **Autonomic Dysregulation:** Fine particulate matter triggers systemic inflammation and autonomic imbalance, elevating acute cardiovascular event risk.
- **Guidance Targets:** Rescheduling early morning walks past 11:00 AM (post-inversion breakup), indoor physical maintenance, continuous clean-air shelter in primary living spaces.

### 2.3 Pregnant Household Members
- **Placental Particle Translocation:** Systemic maternal inflammation and translocated fine particulates are epidemiologically correlated with low birth weight and preterm birth.
- **Guidance Targets:** Precautionary avoidance of localized indoor combustion (chulha, incense, frying), strict avoidance of outdoor exercising during Severe AQI events.

---

## 3. Precautionary Thresholds & Conservative Guidance

### 3.1 Standard CPCB NAQI Operational Thresholds

| Demographic Group | Advisory Level | PM2.5 Threshold | Primary Precautionary Directive |
| :--- | :--- | :--- | :--- |
| **Children** | Precautionary | > 60 µg/m³ (Poor+) | Limit vigorous outdoor activity; avoid early morning playground sessions. |
| **Children** | Urgent | > 120 µg/m³ (Very Poor+) | Suspend outdoor physical education; keep school commute windows sealed. |
| **Older Adults** | Precautionary | > 60 µg/m³ (Poor+) | Shift morning walks to midday (11:00 AM – 3:00 PM). |
| **Older Adults** | Urgent | > 120 µg/m³ (Very Poor+) | Remain indoors; operate continuous mechanical filtration in living quarters. |
| **General Household** | Baseline | > 30 µg/m³ (Moderate+) | Ensure clean cooking ventilation; avoid biomass/agarbatti burning. |

### 3.2 Conservative Guidance Scaling
When a household enables `conservative_guidance: true`:
- Action thresholds are tightened by **25%** (e.g. child precaution triggers at 45 µg/m³ instead of 60 µg/m³).
- Priority classification escalates (`routine` -> `high`, `high` -> `urgent`) at lower atmospheric particulate burdens.
- Ideal for households with highly sensitive members, infants, or post-operative family members.

---

## 4. Deterministic Rule IDs & Traceability

| Rule ID | Demographic Target | Condition | Precautionary Output |
| :--- | :--- | :--- | :--- |
| `RULE_FAM_CHILD_PLAY` | Children | AQI > 200 or PM2.5 > 90 µg/m³ | Shift outdoor sports/play to indoor games; avoid morning park visits. |
| `RULE_FAM_CHILD_COMMUTE` | Children | AQI > 150 or PM2.5 > 60 µg/m³ | Ensure school van/bus windows are closed; wear certified pediatric particulate masks. |
| `RULE_FAM_ELDER_WALK` | Older Adults | AQI > 150 or PM2.5 > 60 µg/m³ | Reschedule morning walks to midday solar mixing window (11 AM to 2 PM). |
| `RULE_FAM_ELDER_INDOOR` | Older Adults | AQI > 250 or PM2.5 > 120 µg/m³ | Restrict outdoor exposure; maintain closed-room filtration in bedroom. |
| `RULE_FAM_GEN_CLEAN_ROOM` | General Household | AQI > 200 or PM2.5 > 90 µg/m³ | Designate one primary bedroom as a dedicated clean-air shelter. |
| `RULE_FAM_GEN_VENT_TIMING` | General Household | AQI > 100 or PM2.5 > 45 µg/m³ | Restrict natural ventilation strictly to midday solar convective window. |
