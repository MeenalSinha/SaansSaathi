# Production Incident Response Plan

**Project:** SaansSaathi
**Severity Levels:** P1 (Critical), P2 (Major), P3 (Minor), P4 (Low)

---

## 1. Incident Severity Definitions & Escalation

| Severity | Definition | Target Initial Response | Escalation Channel |
|---|---|---|---|
| **P1 — Critical** | Total system outage; authentication unavailable; widespread 500 errors; potential data breach. | < 15 minutes | On-call Lead + Engineering Lead via Urgent Call/SMS |
| **P2 — Major** | Real-time AQI or daily planner failing for all users; upstream provider down without fallback; significant latency (> 5s). | < 30 minutes | Slack `#saansaathi-incidents` + On-call |
| **P3 — Minor** | Secondary features impaired (e.g., community report creation, PDF export); localized UI bug. | < 2 hours | Jira / GitHub Issues Priority High |
| **P4 — Low** | Cosmetic glitches, non-breaking translation typos. | Next business day | Standard sprint backlog |

---

## 2. Standard Triage Workflow

```
[ALERT TRIGGERED / REPORT RECEIVED]
               |
               v
    1. Acknowledge Incident (On-call engineer)
               |
               v
    2. Assess Severity & Announce in Incident Channel
               |
               v
    3. Determine blast radius (Frontend vs Backend vs Supabase vs Upstream)
               |
               v
    4. Execute Immediate Mitigation (Rollback / Failover / Cache extension)
               |
               v
    5. Verify Service Restoration via Probes
               |
               v
    6. Conduct Post-Mortem & Publish RCA within 48 Hours
```

---

## 3. Communication Templates

### P1 Public Status Page Notice:
> "We are currently investigating elevated error rates affecting the SaansSaathi real-time air quality dashboard. Our engineering team is actively diagnosing the issue. Updates will follow within 30 minutes."

### Resolved Notice:
> "The issue affecting real-time environmental data has been resolved. All services are operating normally. A full post-incident review will be completed."
