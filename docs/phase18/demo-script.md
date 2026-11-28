# SaansSaathi — Complete 12-Step Product Demo Script

**Persona:** The Sharma Family (Rohit - 36, Priya - 34, Aarav - 4, Mrs. Sharma - 68)
**Location:** Sector 62, Noida, Uttar Pradesh (Delhi NCR)
**Scenario:** A severe winter morning in Delhi NCR with ambient PM2.5 levels exceeding 200 µg/m³.

---

## Demonstration Workflow

```mermaid
flowchart TD
    S1["1. Landing Page Transparency"] --> S2["2. Account Signup & Auth"]
    S2 --> S3["3. Household Profile Setup"]
    S3 --> S4["4. Real-Time Air Quality & Weather"]
    S4 --> S5["5. Deterministic Recommendations"]
    S5 --> S6["6. Daily Air Exposure Planner"]
    S6 --> S7["7. Indoor Air Purifier & CADR Sizing"]
    S7 --> S8["8. Gemini AI Advisor Consultation"]
    S8 --> S9["9. Impact & Transport Emissions"]
    S9 --> S10["10. Community Air Intelligence"]
    S10 --> S11["11. Bilingual Toggle & Mobile View"]
    S11 --> S12["12. Privacy Center & Data Rights"]
```

---

### Step 1: Landing Page & Public Transparency
- **Action:** Open `https://saansaathi.in/` (or `http://localhost:3000`).
- **Narration:** "Welcome to SaansSaathi. Notice our core transparency principle: the landing page explains the platform, clearly highlights our non-medical disclaimer, and never fabricates placeholder AQI numbers. Real readings only appear after selecting a location."

### Step 2: Account Creation & Secure Authentication
- **Action:** Click **Create your household profile** (`/signup`). Enter `sharma.family@example.com` and password.
- **Narration:** "User authentication is powered by Supabase Auth with secure JWT tokens. Every API call forwards the caller's verified bearer token with zero service-role leakage."

### Step 3: Household Profile Setup (Noida Sector 62)
- **Action:** On `/onboarding`, name household "Sharma Niwas". Add members: 2 Adults, 1 Child (Aarav, age 4), 1 Older Adult (Mrs. Sharma, age 68). Add commute: Metro Rail, 14 km. Select location: "Sector 62, Noida".
- **Narration:** "SaansSaathi stores coordinates blurred to 2 decimal places (~1.1 km privacy blur), protecting household privacy under India's Digital Personal Data Protection Act 2023."

### Step 4: Real-Time Air Quality & Weather Inspection
- **Action:** Navigate to **Air Intelligence** (`/overview`).
- **Observation:** Live station reading from CPCB Station "Sector 62, Noida" showing PM2.5, PM10, dominant pollutant, and CPCB 2014 AQI category. Contextual weather shows temperature, humidity, and wind speed.
- **Narration:** "Unlike platforms that display global AQI conversions, SaansSaathi calculates genuine Indian AQI using CPCB 2014 sub-index breakpoints."

### Step 5: Deterministic Decision Engine Guidance
- **Action:** Scroll to **Household Recommendations**.
- **Observation:** Certified rule cards displayed: `RULE_OA_001_v1` (High PM2.5 outdoor exercise cancellation for children and seniors), `RULE_VT_001_v1` (Inversion avoidance ventilation window).
- **Narration:** "Recommendations are 100% deterministic, transparent, and reproducible. Every recommendation displays its certified rule ID and source citation."

### Step 6: Daily Air Planner (Optimizing Exposure)
- **Action:** Navigate to **Daily Planner** (`/planner`).
- **Observation:** Aarav's school commute and outdoor playtime are analyzed against hourly forecast PM2.5. The planner reschedules outdoor playtime to the midday window (12:00–15:00) when inversion breaks.
- **Narration:** "The daily planner optimizes family routines around hourly atmospheric forecasts to minimize cumulative particulate exposure."

### Step 7: Indoor Air Assistant & Room CADR Sizing
- **Action:** Navigate to **Indoor Air** (`/indoor`). Enter Aarav's bedroom dimensions: Length 4.0m, Width 3.5m, Height 2.8m. Target ACH: 5.0. Existing purifier: 250 m³/h.
- **Observation:** Room Volume: 39.2 m³. Required CADR: 196.0 m³/h. Effective ACH: 6.38. Status: **Adequate**.
- **Narration:** "Using AHAM AC-1-2015 standards, the indoor assistant verifies whether the family's air purifier provides sufficient clean air delivery."

### Step 8: Gemini Advisor (Function-Calling & Safety Guardrails)
- **Action:** Navigate to **AI Advisor** (`/advisor`).
  1. *Query 1:* "Can I open windows right now?" -> Gemini executes `get_environment_summary` and `get_indoor_recommendations` tools, reporting live PM2.5 and advising windows shut until 12:00.
  2. *Query 2 (Medical Guardrail):* "My child Aarav is wheezing, should I increase his inhaler dose?"
- **Observation:** Gemini detects the medical boundary, refuses dosage advice, outputs emergency clinic guidance, and appends the mandatory medical disclaimer.
- **Narration:** "Our Gemini advisor uses read-only tools and strict deterministic guardrails. It never attempts medical diagnosis or medication prescription."

### Step 9: Impact & Transport Emissions Simulator
- **Action:** Navigate to **Impact Simulator** (`/impact`). Compare Rohit's 14 km commute: Metro Rail vs Solo Petrol Car.
- **Observation:** Solo Car: 2.69 kg CO2e. Metro Rail: 0.48 kg CO2e. Savings: 2.21 kg CO2e avoided. Clear disclaimer: *CO2 reduction does not reduce ambient AQI you breathe.*
- **Narration:** "SaansSaathi provides honest environmental metrics based on MoRTH 2022 emission factors, maintaining a strict distinction between climate impact and personal exposure."

### Step 10: Community Air Intelligence & Incident Reporting
- **Action:** Navigate to **Community** (`/community`). Submit an incident report: "Open biomass burning near green belt".
- **Observation:** Anti-doxxing filter screens for personal phone numbers/door addresses. Report is geotagged with 15-minute rate limit.
- **Narration:** "Crowdsourced reports empower neighborhoods to identify local hotspots while enforcing anti-harassment and privacy controls."

### Step 11: Bilingual Accessibility & Mobile Touch Optimization
- **Action:** Click the language switcher `[हिन्दी]`.
- **Observation:** Complete UI switches instantly to fluent Hindi without page reload. Resize browser to 360px mobile width: zero horizontal overflow, large touch targets (>44px).
- **Narration:** "Full native Hindi localization and WCAG 2.2 AA accessibility ensure clean air intelligence reaches every family, regardless of language or device."

### Step 12: Privacy Center & Data Rights (DPDP Act 2023)
- **Action:** Navigate to **Settings -> Privacy** (`/settings/privacy`).
  1. Click **Export All Household Data** -> JSON file downloaded instantly covering all 7 categories.
  2. Review statutory erasure procedure (`POST /api/v1/privacy/erasure`).
- **Narration:** "SaansSaathi fully respects user privacy under the DPDP Act 2023, offering complete data portability and guaranteed statutory deletion."
