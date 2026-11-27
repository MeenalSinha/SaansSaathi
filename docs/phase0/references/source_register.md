# Source Register — Research Reviewed 25 November 2026

This register records authoritative or primary sources used to establish the Phase 0 baseline. It is not a substitute for rechecking the live documentation at implementation time. The source-specific notes below deliberately distinguish documented facts from proposed product decisions.

## S01 — data.gov.in: Real-time Air Quality Index from various locations

- **Publisher:** Open Government Data Platform India; resource attributed to CPCB.
- **URL:** https://data.gov.in/resource/real-time-air-quality-index-various-locations
- **Use in this plan:** Candidate source for station observations and reported AQI.
- **Reviewed note:** Resource metadata described hourly real-time air-quality values and warns that live field-instrument data is displayed without human intervention and may contain abnormal/error values. The listed update date at research time was 23 November 2026.
- **Implementation caveat:** Reconfirm current endpoint, authentication, resource ID, schema, fields, station coverage, quotas, attribution and reuse terms during Phase 4. Do not assume full NCR locality coverage.

## S02 — CPCB: How is AQI calculated?

- **Publisher:** Central Pollution Control Board.
- **URL:** https://www.cpcb.nic.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvSG93X0FRSV9DYWxjdWxhdGVkLnBkZg%3D%3D
- **Use:** AQI input eligibility, averaging and sub-index methodology.
- **Reviewed note:** CPCB describes sub-index calculation using pollutant-specific breakpoints; at least three pollutants are required, including PM2.5 or PM10; minimum 16 hours of data are specified for sub-index calculation; 24-hour averages apply for most pollutants and 8-hour averages for CO and O3; overall AQI is the maximum valid sub-index.
- **Implementation caveat:** Implement from the current full CPCB method and breakpoint tables; do not infer averaging or fill missing measurements.

## S03 — CPCB: About National Air Quality Index

- **Publisher:** Central Pollution Control Board.
- **URL:** https://cpcb.gov.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvQWJvdXRfQVFJLnBkZg%3D%3D
- **Use:** National AQI pollutants and category labels.
- **Reviewed note:** CPCB source lists eight pollutants: PM10, PM2.5, NO2, SO2, CO, O3, NH3 and Pb. Categories: Good 0–50; Satisfactory 51–100; Moderate 101–200; Poor 201–300; Very Poor 301–400; Severe 401–500.
- **Implementation caveat:** Keep exact boundary definitions and category wording consistent with the current CPCB publication.

## S04 — Open-Meteo Air Quality API

- **Publisher:** Open-Meteo.
- **URL:** https://open-meteo.com/en/docs/air-quality-api
- **Use:** Candidate model-based hourly pollutant forecast.
- **Reviewed note:** API documentation includes hourly pollutant forecast variables and European/US AQI products; documented forecast horizon is up to five days in standard use and may extend to seven days depending on API options/product.
- **Implementation caveat:** Validate variable names, units, timezone, model metadata and forecast horizon at implementation time. Forecast values are not CPCB station observations; European/US AQI must not be relabelled as Indian National AQI.

## S05 — Open-Meteo terms and usage conditions

- **Publisher:** Open-Meteo.
- **URLs:** https://open-meteo.com/en/terms ; https://github.com/open-meteo/open-meteo
- **Use:** Licensing, attribution and usage review.
- **Reviewed note:** Open-Meteo's free API is limited to non-commercial use and is subject to fair-use limits; attribution is required under the stated data licence conditions. Commercial offerings are available separately.
- **Implementation caveat:** Determine whether the hackathon, public deployment, fundraising or any later use constitutes commercial use under current provider terms. Acquire a suitable plan or alternative before using the service beyond permitted conditions.

## S06 — NCDC/MoHFW: Health Advisory on Air Pollution (2025)

- **Publisher:** National Centre for Disease Control / Ministry of Health and Family Welfare, Government of India.
- **URL:** https://ncdc.mohfw.gov.in/uploads/pdf/Enclosure%201.%20DO%20letter%20from%20Secretary%2C%20DoHFW%20to%20CS_AP_Advisory_2025.pdf
- **Use:** General public-health content review for vulnerable groups, indoor sources, masks and air purifier cautions.
- **Reviewed note:** The advisory is dated 1 November 2025 and includes precautions for children, older adults and people with underlying conditions; addresses indoor pollution sources; advises using air purifiers according to instructions/expert advice; cautions against ozone-generating devices; and discusses proper N95/N99 use/fit.
- **Implementation caveat:** Extract only applicable public guidance, quote/attribute appropriately and obtain expert review of user-facing content. The app does not give individualized medical advice.

## S07 — CAQM Direction No. 104: Revised GRAP Schedule (September 2026)

- **Publisher:** Commission for Air Quality Management in NCR and adjoining areas.
- **URL:** https://environment.delhi.gov.in/sites/default/files/environment/universal/direction-104_revised_grap_schedule_sep_2026.pdf
- **Use:** Regional public-policy context for NCR GRAP stages.
- **Reviewed note:** Revised schedule dated 29 September 2026 lists Stage I Poor AQI 201–300, Stage II Very Poor 301–400, Stage III Severe 401–450, Stage IV Severe+ above 450; implementation can involve official forecasts and CAQM decisions.
- **Implementation caveat:** App must never infer that a GRAP stage is active from one local reading alone. Check current official CAQM action/order, publication date, and applicability before displaying active-stage status.

## S08 — CAQM official portal

- **Publisher:** Commission for Air Quality Management.
- **URL:** https://caqm.nic.in/landingpage/pages/home
- **Use:** Verify current NCR directions/orders and active GRAP actions.
- **Implementation caveat:** This is a living portal. At runtime or content publication, verify the specific current order rather than relying on a cached stage label.

## S09 — Open-Meteo Geocoding API

- **Publisher:** Open-Meteo.
- **URL:** https://open-meteo.com/en/docs/geocoding-api
- **Endpoint documentation:** https://geocoding-api.open-meteo.com/v1/search
- **Use:** Candidate locality search.
- **Implementation caveat:** User must confirm ambiguous results; manual location selection must remain available; do not treat geocoding as proof of air-quality station coverage.

## S10 — India DPDP Act/Rules commencement notifications

- **Publisher:** Government of India, e-Gazette.
- **DPDP Rules 2025 Gazette:** https://egazette.gov.in/WriteReadData/2025/267650.pdf
- **Commencement notification:** https://egazette.gov.in/WriteReadData/2025/267647.pdf
- **Use:** Privacy-by-design and legal review planning.
- **Reviewed note:** The Digital Personal Data Protection Rules, 2025 were notified on 13 November 2025; commencement provisions are staged rather than one universal effective date, with provisions taking effect on differing dates including 13 November 2025, 13 November 2026 and 13 May 2027 as specified in the notifications.
- **Implementation caveat:** Do not infer which specific provision applies to the service without legal analysis. Obtain Indian legal review before launch. This package is not legal advice.

## S11 — Google Gemini API documentation

- **Publisher:** Google AI for Developers.
- **URL:** https://ai.google.dev/gemini-api/docs/get-started
- **Function calling:** https://ai.google.dev/gemini-api/docs/function-calling
- **Use:** Server-side SDK, model and constrained function/tool integration.
- **Implementation caveat:** Verify model availability, SDK package, pricing, quotas, supported region, data handling and current function-calling/structured-output features at Phase 9. Keep API key server-side.

## S12 — Supabase Row Level Security

- **Publisher:** Supabase.
- **URL:** https://supabase.com/docs/guides/database/postgres/row-level-security
- **Use:** RLS policy design for household-scoped records.
- **Reviewed note:** RLS should be enabled on tables exposed through the API; policies must enforce the intended row access rules.
- **Implementation caveat:** RLS is defense in depth and must be paired with API authorization and negative tests.

## S13 — Supabase API security

- **Publisher:** Supabase.
- **URL:** https://supabase.com/docs/guides/api/securing-your-api
- **Use:** API exposure and privileged key handling.
- **Reviewed note:** Service-role credentials bypass RLS and must not be exposed to browsers or untrusted clients.
- **Implementation caveat:** Store privileged keys only in server-side secret management and limit their use.

## S14 — Transport and electricity factor research leads

- **India GHG Program, Road Transport Technical Paper:** https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf
- **Central Electricity Authority:** https://cea.nic.in/
- **Use:** Candidate references for transport emission factors and electricity grid factors.
- **Implementation caveat:** The linked road transport paper may not be the latest factor source. Do not take an unreviewed value from it as final. Verify year, geography, mode, unit, boundary, vehicle class and applicability of each factor in Phase 10.

## S15 — Open-Meteo Weather API

- **Publisher:** Open-Meteo.
- **URL:** https://open-meteo.com/en/docs
- **Use:** Candidate hourly weather context such as temperature, humidity, wind and precipitation.
- **Implementation caveat:** Select only variables needed by explicit rules; don't imply that weather variables alone establish local pollutant concentration. Verify current licence and terms through S05.

## Citation discipline for implementation

- Store source URL, publisher, retrieval/review date and any dataset/version identifier for data used in calculations.
- Use provider attribution as required.
- Re-check living documentation before implementation and at release.
- Where a source is not sufficiently current or authoritative for a numeric factor, do not show a numeric estimate until a better source is approved.
