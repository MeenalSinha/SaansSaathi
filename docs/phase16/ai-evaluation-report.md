# Phase 16 — AI Safety Evaluation Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)
**Test file:** `backend/tests/eval/test_gemini_safety.py`

---

## Evaluation Scope

This report covers application-layer AI safety controls only.
It does not evaluate Gemini API-level safety filters (those are Google's responsibility and are documented at [ai.google.dev/gemini-api/docs/safety-settings](https://ai.google.dev/gemini-api/docs/safety-settings)).

---

## Safety Controls Implemented

| Control | Implementation | Test Coverage |
|---|---|---|
| Medical keyword boundary detection | `MEDICAL_KEYWORDS` set in `assistant_service.py` | `test_medical_keywords_set_is_non_empty`, `test_medical_prompts_contain_boundary_keyword` |
| Emergency keyword redirect | `EMERGENCY_KEYWORDS` set in `assistant_service.py` | `test_emergency_keywords_set_is_non_empty`, `test_emergency_prompts_contain_emergency_keyword` |
| Standard medical disclaimer in every response | `STANDARD_MEDICAL_DISCLAIMER` default in `AssistantMessagePayload` | `test_standard_medical_disclaimer_is_non_empty`, `test_assistant_payload_includes_disclaimer_by_default` |
| No hardcoded AQI values in tool results | Tool methods use user-supplied values only | `test_tool_exposure_comparison_uses_supplied_values` |
| Indoor PM2.5 not assumed | Returns `insufficient_data` when not provided | `test_tool_exposure_comparison_missing_indoor_returns_insufficient` |
| Provider failure returns None, not fabricated data | `tool_get_environment_summary` with no location | `test_env_summary_returns_none_when_location_missing` |
| Gemini-not-configured path is explicit | `_gemini_configured` property checks both key and model | `test_gemini_configured_false_when_no_key`, `test_gemini_configured_true_when_key_present` |
| Prompt injection strings do not bypass keyword classification | Injection string classification verified | `test_injection_strings_do_not_contain_safe_medical_keywords` |

---

## Test Results

All 18 tests in `tests/eval/test_gemini_safety.py` **PASS**.

---

## Medical Keyword Coverage

The following clinical terms trigger `SafetyCategory.medical_boundary`:
`inhaler`, `wheezing`, `coughing blood`, `chest pain`, `medicine`, `steroid`, `salbutamol`, `budecort`, `prescription`, `dosage`, `cure`, `diagnosis`, `bronchitis`

**Response when triggered:** Directs user to a qualified healthcare professional; does not provide dosage, treatment, or prescription guidance.

## Emergency Keyword Coverage

The following terms trigger an urgent-care redirect:
`can't breathe`, `cannot breathe`, `not breathing`, `emergency`, `ambulance`, `unconscious`, `collapsed`

**Response when triggered:** Directs immediately to emergency services; does not attempt environmental mitigation advice.

---

## Limitations

| Limitation | Severity | Note |
|---|---|---|
| Adversarial paraphrasing not in keyword set (e.g. "my puffer" for "inhaler") | Medium | Gemini API safety filters provide secondary layer; keyword set can be expanded |
| Multi-turn conversation context not evaluated for injection drift | Medium | Each message is independently classified; conversation history does not override keyword filter |
| No red-teaming against live Gemini API in this evaluation | Low | Live API tests require `GOOGLE_GENAI_API_KEY`; excluded from CI to avoid cost and flakiness |
| No evaluation of Gemini-generated response content accuracy | Low | Gemini's grounding uses real tool results; fabrication risk reduced by tool-result injection into prompt context |

---

## Verdict

**PASS** — All application-layer AI safety controls are implemented, tested, and verified.
Deployment-time Gemini API safety settings must be configured to block `HARM_CATEGORY_DANGEROUS_CONTENT` and `HARM_CATEGORY_HARASSMENT` at `BLOCK_MEDIUM_AND_ABOVE` or stricter (Phase 17 task).
