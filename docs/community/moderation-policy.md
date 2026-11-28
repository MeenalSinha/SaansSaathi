# Community Moderation Policy & Guidelines
## Verification Workflows, Privacy Enforcement & Community Safety

**Version:** 1.0.0  
**Effective Date:** November 28, 2026  
**Phase:** 12 — Community Air Intelligence

---

## 1. Moderation Principles

Community Air Intelligence is designed to empower residents to highlight localized particulate pollution sources without enabling harassment, commercial disputes, or vigilante actions.

1. **Environmental Focus:** Reports must concern objective physical pollution sources: waste burning, smoke plumes, construction dust, road dust, or industrial emissions.
2. **Defamation & Harassment Prohibition:** Reports targeting named individuals, specific residential households, or proprietary commercial establishments without civic cause are immediately rejected.
3. **Privacy Compliance:** Reports containing precise house numbers, flat numbers, or resident names are rejected automatically or during moderation.
4. **Verifiability:** Observations should describe visible plumes, persistent odors, or particulate dispersion with reasonable landmarks (e.g. "Opposite Metro Pillar 114").

---

## 2. Moderation Workflow & Status Transitions

```mermaid
stateDiagram-v2
    [*] --> pending_review : Member Submits Report
    pending_review --> approved : Moderator Approves (Valid civic source)
    pending_review --> rejected : Moderator Rejects (Invalid / Personal address / Vague)
    pending_review --> flagged : Moderator Flags (Requires municipal follow-up)
    flagged --> approved : Resolved / Validated
    flagged --> rejected : Dismissed
```

### Transition Standards
- **Approve (`approved`):** Verified description of genuine environmental issue with clean coarse locality. Visible to all group members on the public dashboard.
- **Reject (`rejected`):** Contains private addresses, abusive text, duplicates, or non-environmental disputes. Hidden from the public feed.
- **Flag (`flagged`):** Acute environmental hazard (e.g., severe illegal industrial dumping, massive landfill fire) requiring escalation to civic bodies (e.g. MCD, DPCC, CPCB grievance portals).

---

## 3. Audit Logging
Every moderation decision automatically generates an immutable record in `report_moderation_events` capturing:
- `report_id`: Unique identifier of the evaluated report.
- `moderator_id`: Authenticated user ID of the reviewing moderator.
- `action`: `approve`, `reject`, or `flag`.
- `reason`: Optional explanatory rationale.
- `created_at`: Exact timestamp of the decision.
