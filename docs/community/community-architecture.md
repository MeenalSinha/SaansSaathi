# Community Air Intelligence Architecture
## Neighbourhood Air Collectives, Crowdsourced Reporting & Collective Action

**Version:** 1.0.0  
**Effective Date:** November 28, 2026  
**Phase:** 12 — Community Air Intelligence

---

## 1. System Objectives & Guiding Principles

Individual household air mitigation (air purifiers, window sealing, routine rescheduling) provides defense in depth, but reducing atmospheric particulate burden requires collective neighbourhood awareness and coordinated civic action.

Phase 12 introduces **Community Air Intelligence**:
1. **Hyperlocal Ground Observations:** Allowing verified residents to report open waste burning, construction dust resuspension, and localized biomass burning that ground monitors cannot spatially isolate.
2. **Strict Privacy Preservation (Zero Resident Profiling):** Protecting community reporters and neighbours by strictly enforcing coarse locality descriptions (e.g. landmarks, major intersections, metro stations) while prohibiting house, flat, or door numbers.
3. **Moderate-First Quality Assurance:** Ensuring all user reports enter a `pending_review` workflow moderated by authorized community volunteers before public dashboard exposure.
4. **Collective Civic Initiatives:** Enabling community coalitions to organize low-cost, collective mitigation (e.g., anti-idling school gate campaigns, roadside canopy dust-washing, shared carpooling drives).

---

## 2. Entity Model & Relationship Schema

```mermaid
erDiagram
    COMMUNITY_GROUPS ||--o{ COMMUNITY_MEMBERSHIPS : contains
    COMMUNITY_GROUPS ||--o{ COMMUNITY_REPORTS : hosts
    COMMUNITY_GROUPS ||--o{ COMMUNITY_INITIATIVES : organizes
    COMMUNITY_REPORTS ||--o{ REPORT_MODERATION_EVENTS : audited_by
    COMMUNITY_INITIATIVES ||--o{ INITIATIVE_PARTICIPATION : joined_by
    USERS ||--o{ COMMUNITY_MEMBERSHIPS : holds
    USERS ||--o{ COMMUNITY_REPORTS : submits
    USERS ||--o{ INITIATIVE_PARTICIPATION : pledges
```

### Table Definitions & Constraints
- `community_groups`: Regional collectives with `name`, `slug`, `locality`, `city`.
- `community_memberships`: User association with role (`member`, `moderator`, `admin`).
- `community_reports`: Hyperlocal incidents with `category`, `coarse_locality`, `description`, `severity`, `status` (`pending_review`, `approved`, `flagged`, `rejected`).
- `report_moderation_events`: Immutable audit trail of every moderation decision.
- `community_initiatives`: Collective actions with `action_type`, `target_date`, `status`.
- `initiative_participation`: Resident pledges with `status` (`pledged`, `completed`).

---

## 3. Row-Level Security (RLS) Implementation

All 6 community tables enforce strict PostgreSQL Row-Level Security:
- `anon` role is revoked from all access (fail-closed).
- Public members can read `approved` reports and public `community_groups`.
- Unapproved reports (`pending_review`, `flagged`, `rejected`) are visible solely to the submitting author and group `moderator`/`admin` roles.
- Moderation operations require active `moderator` or `admin` membership in the parent group.
