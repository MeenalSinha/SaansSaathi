# SaansSaathi — Daily Plan Lifecycle & State Transitions

**Document ID:** `docs/planner/plan-lifecycle.md`  
**Phase:** Phase 7 (AI-Powered Daily Routine Planner)  
**Entities:** `daily_plans`, `activity_events`

---

## 1. Daily Plan State Machine

A daily plan represents an optimized schedule for a specific household on a calendar date:

```
                  +-----------+
                  |   draft   |
                  +-----+-----+
                        |
                        v
                  +-----------+
                  |  active   +<-----+ (re-generate)
                  +-----+-----+      |
                        |            |
         +--------------+------------+
         |                           |
         v                           v
   +-----------+               +-----------+
   | superseded|               |  expired  |
   +-----------+               +-----------+
```

| State | Definition | Trigger |
|---|---|---|
| `draft` | Plan constructed in memory or staging before persistence. | Internal pipeline generation. |
| `active` | The currently authoritative schedule for the household on that date. | `POST /api/v1/plans/daily` or initial fetch. |
| `superseded` | A previous version replaced by a freshly generated plan for the same date. | Re-generating plan when an active plan exists. |
| `expired` | Historical plan whose target calendar date has passed. | Midnight rollover in household timezone. |

---

## 2. Activity Event Action Lifecycle

Each activity recommendation inside a plan tracks the household's interaction state:

```
                 +-------------------+
                 |    recommended    |
                 +----+---------+----+
                      |         |
          +-----------+         +-----------+
          |                                 |
          v                                 v
   +--------------+                  +--------------+
   |   accepted   |                  |  dismissed   |
   +------+-------+                  +--------------+
          |
          +-------------------+
          |                   |
          v                   v
   +--------------+    +--------------+
   | rescheduled  |    |  completed   |
   +--------------+    +--------------+
```

| Action Status | Meaning | API Trigger |
|---|---|---|
| `recommended` | Engine-suggested timing based on diurnal curve. | Initial plan generation. |
| `accepted` | Household confirmed intent to follow recommendation. | `PATCH /activities/{id}` with `action_status="accepted"` |
| `rescheduled` | User altered start or end times to fit schedule. | `PATCH /activities/{id}` with `action_status="rescheduled"` and validated start/end timestamps. |
| `completed` | Household completed the activity safely. | `PATCH /activities/{id}` with `action_status="completed"` |
| `dismissed` | Household declined recommendation. | `PATCH /activities/{id}` with `action_status="dismissed"` |

---

## 3. Database Integrity & Concurrency

- **Cascading Deletions:** Deleting a household cascades to its `daily_plans`, which in turn cascades to `activity_events`.
- **Temporal Check Constraint:** Every activity enforces `CHECK (suggested_end >= suggested_start)`.
- **Row-Level Security:** Members can only view and mutate activities belonging to their own household plans.
