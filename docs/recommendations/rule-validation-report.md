# Recommendation Rule Validation Report

## Scope & Inventory
All 7 recommendation rules implemented in `backend/app/config/recommendation_rules/` were audited against scientific literature, regulatory guidelines, and clinical safety baselines:
1. `RULE_OA_001_v1`: Outdoor Exercise Guidance (Vulnerable Groups)
2. `RULE_OA_002_v1`: Severe Smog General Outdoor Activity Curtailment
3. `RULE_HP_001_v1`: Certified Particulate Respirator Guidance (Masks)
4. `RULE_VT_001_v1`: Dynamic Ventilation Window Support & Indoor Air Quality
5. `RULE_ISC_001_v1`: Indoor Source Curtailment (Incense, Dhoop, Frying)
6. `RULE_CM_001_v1`: Commute Exposure Mitigation (Active/Transit)
7. `RULE_BC_001_v1`: Practical Budget-Tier Air Cleaning Solutions

---

## Validation Findings

### Rule `RULE_VT_001_v1` (Dynamic Ventilation)
- **Previous Status:** Contained static time windows ("6:00 PM to 11:00 AM" and "1:00 PM to 3:00 PM").
- **Audit Defect:** Fixed clock hours fail to account for daily meteorological shifts, wind variations, or overcast winter conditions. Crucially, sealing homes for 17 consecutive hours without mechanical ventilation causes indoor carbon dioxide (CO2) to exceed 1500–2500 ppm, causing cognitive impairment, headaches, and lethargy.
- **Remediation:** Refactored into dynamic, condition-dependent advice linked to daytime solar heating and atmospheric mixing. Added explicit CO2 build-up warnings and recommended brief 10–15 minute cross-ventilation pulses when indoor air becomes stuffy.

### Rule `RULE_HP_001_v1` (Masks & Respirators)
- **Previous Status:** Cited only N95, KN95, and FFP2.
- **Audit Defect:** Omitted the Indian national standard, Bureau of Indian Standards BIS IS 9473.
- **Remediation:** Explicitly incorporated BIS IS 9473 (Class FFP2/FFP3) alongside European EN 149 and US NIOSH 42 CFR 84. Added warnings against decorative single-layer cloth masks and uncertified valve masks.
