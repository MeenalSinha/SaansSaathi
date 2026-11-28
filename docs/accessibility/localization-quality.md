# Localization Quality & Hindi Environmental Catalog

## 1. Objectives
SaansSaathi serves urban family households in Delhi NCR, where bilingual (English and Hindi) accessibility is essential for equitable public health communication. Phase 14 delivers a complete Hindi localization catalog (`frontend/messages/hi/common.json`) crafted with authentic, conversational, and precise vocabulary.

## 2. Cultural & Regional Environmental Terminology
Rather than applying literal or mechanical translations, terminology reflects standard North Indian and Delhi NCR environmental usage:

| Concept / English Key | Hindi Translation | Linguistic Rationale |
| :--- | :--- | :--- |
| **Air Quality Index (AQI)** | वायु गुणवत्ता सूचकांक (एक्यूआई) | Recognizable official CPCB standard alongside phonetic colloquial acronym. |
| **Winter Smog / Inversion** | शीतकालीन स्मॉग / तापमान इनवर्जन | Plain description paired with meteorological inversion concept. |
| **GRAP IV Emergency** | ग्रैप चरण IV आपातकाल | Standard Commission for Air Quality Management (CAQM) terminology. |
| **Quiet Hours** | शांत समय / विश्राम अवधि | Natural phrasing for overnight sleep protection without alarms. |
| **Ventilation Window** | सुरक्षित संवातन / खिड़कियाँ खोलने का समय | Action-oriented guidance understandable by all household members. |
| **Household Profile** | पारिवारिक प्रोफ़ाइल | Welcoming family-centric terminology. |

## 3. Translation Architecture
- Catalogs: Statically bundled `en` and `hi` dictionaries in `frontend/messages/`.
- Fallback Strategy: If an individual key is missing from a locale, the engine deterministically falls back to English, preserving layout integrity and preventing blank labels.
- Interpolation: Safe variable replacement `{label}`, `{count}`, `{percent}` verified in automated test suite.
