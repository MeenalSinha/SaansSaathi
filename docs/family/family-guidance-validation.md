# Family Guidance Validation & Scientific Baseline

**Document Reference:** `docs/family/family-guidance-validation.md`  
**Governing Standard:** CPCB NAQI Guidelines, Indian Academy of Pediatrics (IAP) Environmental Health Advisory, WHO Indoor Air Quality Standards  
**Scope:** Phase 11 Family Protection Logic Verification

---

## 1. Scientific Principles & Target Groups

The family protection engine evaluates environmental risks for four distinct demographic groups without gathering invasive personal details:

1. **Infants & Children (< 12 years)**:
   - *Physiological Rationale*: Children have a higher respiratory minute volume per kilogram of body weight compared to adults and narrower peripheral airways. During aerobic play, oral breathing bypasses nasal filtration.
   - *Clinical Standard*: Indian Academy of Pediatrics (IAP) Advisory on Pediatric Air Pollution.
   - *Engine Trigger*: Ambient $\text{PM}_{2.5} > 60\ \mu\text{g/m}^3$ triggers high-priority outdoor play reduction; $\text{PM}_{2.5} > 120\ \mu\text{g/m}^3$ triggers certified BIS IS 9473 FFP2/N95 pediatric mask requirements.

2. **Older Adults (65+ years)**:
   - *Physiological Rationale*: Diminished cardiovascular reserve and mucociliary clearance in aging lungs increase vulnerability to winter ground-level temperature inversions.
   - *Clinical Standard*: Indian Chest Society & Ministry of Health and Family Welfare (MoHFW) Geriatric Environmental Health Guidelines.
   - *Engine Trigger*: Morning ground inversions (6:00 AM - 8:30 AM) prompt rescheduling outdoor walks to midday/afternoon or indoor HEPA-filtered hallways.

3. **Adult Commuters**:
   - *Physiological Rationale*: Arterial road corridors in Delhi NCR carry peak black carbon, ultrafine particulates, and nitrogen oxides.
   - *Guideline Standard*: Central Pollution Control Board (CPCB) Vehicular Exposure Research.
   - *Engine Trigger*: $\text{PM}_{2.5} > 90\ \mu\text{g/m}^3$ prompts HVAC cabin air recirculation and switching from two-wheelers to Delhi Metro / AC public transport.

4. **General Household**:
   - *Indoor Air Hygiene*: Strict elimination of combustion sources (agarbatti, dhoop, mosquito coils) and mandatory kitchen exhaust operation.
   - *Ventilation Rule*: Natural cross-ventilation pulses allowed *only* when outdoor $\text{PM}_{2.5} \le 60\ \mu\text{g/m}^3$. If outdoor air exceeds $60\ \mu\text{g/m}^3$, the building envelope is sealed with continuous HEPA filtration.

---

## 2. Sensor Offline Integrity

If ambient monitoring stations are offline or coordinate resolution returns `null`:
- The engine **never** fabricates a fallback reading (e.g. 50 µg/m³).
- `pm25` is returned as `null`.
- The engine returns actionable baseline indoor source control guidance with an honest notification that local station telemetry is temporarily unavailable.
