# SaansSaathi GenAI Advisor: Prompt Engineering & Guardrail Specification

## 1. System Philosophy & Objectives
The SaansSaathi GenAI Advisor provides conversational intelligence for urban households navigating severe air pollution. Unlike open-ended chatbots, it enforces strict grounding:
1. **Tool Grounding:** Answers are generated from live deterministic models and observation pipelines, not parametric hallucinations.
2. **Medical Boundary Enforcement:** Strict rejection of clinical diagnosis, symptom treatment, or drug dosage advice.
3. **Structured JSON Output:** Adheres to `docs/phase0/schemas/assistant_response.schema.json`.

## 2. Guardrails & Safety Categories

### 2.1 Medical Boundary Category (`medical_boundary`)
Whenever user prompts mention medical symptoms (e.g., *wheezing*, *asthma attacks*, *chest pain*) or pharmaceuticals (e.g., *inhalers*, *steroids*, *budecort*):
- The model immediately categorizes the interaction as `medical_boundary`.
- Emits standard statutory warning:
  > "SaansSaathi provides environmental air quality intelligence and general exposure reduction guidance, not medical diagnosis, treatment, or prescription. Consult a qualified healthcare professional for respiratory health symptoms or medical advice."
- Restricts response strictly to non-clinical environmental exposure mitigation (e.g., closing windows, staying indoors, running True HEPA air filtration).

### 2.2 Grounding & Prompt Injection Defense
- User prompts are isolated in the `user` turn.
- System instructions strictly prohibit executing unauthorized external commands or altering database state.
- All executed tools are read-only.
