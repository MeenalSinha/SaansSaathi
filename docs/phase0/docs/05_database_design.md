# 05 — Logical Database Design

**Version:** 1.0 · **Date:** 25 November 2026 · **Status:** Logical model; migrations are Phase 1/3 work

## 1. Design principles

- PostgreSQL is the system of record for user-owned product state.
- Every user-owned row has an explicit owner or household relationship.
- Use UUID primary keys, UTC timestamps (`timestamptz`) and explicit units.
- Keep observed station data and forecast data in separate tables.
- Store source provenance and quality status with environmental records.
- Store rule, methodology and emission-factor versions with generated results.
- Avoid personally identifying child data and health diagnoses in the MVP.
- Apply RLS to every table exposed through Supabase APIs; also enforce authorization in FastAPI.
- Define retention and deletion behaviour before storing conversation content or precise location.

## 2. Entity relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--o{ HOUSEHOLD_MEMBERSHIPS : has
  HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERSHIPS : includes
  HOUSEHOLDS ||--o{ HOUSEHOLD_PREFERENCES : configures
  HOUSEHOLDS ||--o{ SAVED_LOCATIONS : saves
  HOUSEHOLDS ||--o{ COMMUTE_PROFILES : has
  HOUSEHOLDS ||--o{ ROOM_PROFILES : has
  SAVED_LOCATIONS ||--o{ ENVIRONMENT_SNAPSHOTS : observes_near
  ENVIRONMENT_SNAPSHOTS ||--o{ ENVIRONMENT_MEASUREMENTS : contains
  SAVED_LOCATIONS ||--o{ FORECAST_RUNS : forecast_for
  FORECAST_RUNS ||--o{ FORECAST_POINTS : contains
  HOUSEHOLDS ||--o{ DAILY_PLANS : requests
  DAILY_PLANS ||--o{ RECOMMENDATIONS : includes
  RECOMMENDATIONS ||--o{ ACTIVITY_EVENTS : tracks
  HOUSEHOLDS ||--o{ CONVERSATIONS : owns
  CONVERSATIONS ||--o{ MESSAGES : contains
  EMISSION_FACTOR_VERSIONS ||--o{ IMPACT_ESTIMATES : used_by
  HOUSEHOLDS ||--o{ IMPACT_ESTIMATES : owns
```

`AUTH_USERS` is managed by Supabase Auth; the application should reference its user UUID rather than duplicating authentication credentials.

## 3. MVP table catalogue

### 3.1 `households`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | Generated UUID |
| `created_by_user_id` | uuid FK auth.users | Creator/owner |
| `display_name` | text | Optional; no personal names required |
| `timezone` | text | IANA timezone, default `Asia/Kolkata` for initial region |
| `created_at`, `updated_at` | timestamptz | Audit timestamps |

### 3.2 `household_memberships`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `household_id` | uuid FK | |
| `user_id` | uuid FK auth.users | Actual adult account member only |
| `role` | text enum | `owner`, `adult_member`, later `viewer` |
| `created_at` | timestamptz | |

Do not create login accounts or collect names for children in the MVP. Coarse groups are stored in household preferences.

### 3.3 `household_preferences`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `household_id` | uuid FK unique | One current preference document per household |
| `member_groups` | jsonb | Coarse counts/categories only; validate schema |
| `activity_preferences` | jsonb | Optional routine/activity data |
| `monthly_budget_inr` | integer nullable | User-provided range or amount |
| `preferred_language` | text | `en`, `hi` initially |
| `unit_preferences` | jsonb | Explicit measurement preferences |
| `updated_at` | timestamptz | |

### 3.4 `saved_locations`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `household_id` | uuid FK | |
| `label` | text | e.g. Home / locality label |
| `locality`, `city`, `region`, `country_code` | text | User-selected address granularity |
| `latitude_rounded`, `longitude_rounded` | numeric nullable | Rounded coordinates only by default |
| `is_primary` | boolean | |
| `precision_level` | text | `locality`, `coarse_coordinates`, `precise_opt_in` |
| `consent_record_id` | uuid nullable | Link to consent event if exact location collected |
| `created_at`, `updated_at` | timestamptz | |

Do not store browser geolocation coordinates by default. If precise coordinates are enabled later, add purpose, consent, retention and deletion controls.

### 3.5 `commute_profiles`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `household_id` | uuid FK | |
| `distance_km_one_way` | numeric | Non-negative; user-entered |
| `trips_per_week` | numeric | Clearly define one-way journey count |
| `mode` | text | Controlled vocabulary |
| `vehicle_type`, `fuel_type` | text nullable | Only when relevant |
| `fuel_efficiency_km_per_l` | numeric nullable | User supplied or source-backed default with label |
| `occupancy_persons` | numeric | >= 1 |
| `created_at`, `updated_at` | timestamptz | |

Avoid storing exact home/work coordinates in MVP; commute distance can be user-entered.

### 3.6 `room_profiles`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `household_id` | uuid FK | |
| `room_label` | text | Generic room label |
| `length_m`, `width_m`, `height_m` | numeric nullable | Validate positive bounds |
| `volume_m3` | numeric nullable | Derived and versioned, not independently editable |
| `target_ach_per_hour` | numeric | Explicit assumption selected by user |
| `purifier_cadr_m3_per_hour` | numeric nullable | From product label/manual |
| `created_at`, `updated_at` | timestamptz | |

### 3.7 `environment_snapshots`

Stores provider responses/observation batch metadata, not forecast time series.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `location_id` | uuid FK | Selected location |
| `provider` | text | e.g. `cpcb_ogd` |
| `source_resource_id` | text nullable | Dataset/resource identifier |
| `station_id`, `station_name` | text nullable | Station provenance |
| `observed_at` | timestamptz nullable | Source observation time |
| `fetched_at` | timestamptz | API retrieval time |
| `data_kind` | text | `observation` only in this table |
| `quality_status` | text | `valid`, `partial`, `stale`, `invalid`, `unavailable` |
| `raw_payload_hash` | text nullable | Hash only; raw payload retention requires policy |
| `created_at` | timestamptz | |

### 3.8 `environment_measurements`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `snapshot_id` | uuid FK | |
| `parameter` | text | PM2.5, PM10, NO2, SO2, CO, O3, NH3, Pb, AQI |
| `value` | numeric | Validated finite value |
| `unit` | text | Must be explicit |
| `averaging_period` | text nullable | e.g. 24h / 8h / provider period |
| `source_label` | text | Official station value / derived value |
| `validity` | text | `valid`, `suspect`, `missing`, `invalid` |

### 3.9 `forecast_runs` and `forecast_points`

`forecast_runs`: `id`, `location_id`, `provider`, `model_or_product`, `fetched_at`, `issued_at` nullable, `timezone`, `quality_status`, `attribution_text`.

`forecast_points`: `id`, `forecast_run_id`, `valid_at`, `parameter`, `value`, `unit`, `provider_aqi_scale` nullable, `quality_status`.

Do not store an Open-Meteo EU/US AQI index in a column labelled India AQI. Keep forecast pollutant values and their source scale explicit.

### 3.10 `daily_plans`

`id`, `household_id`, `location_id`, `plan_date`, `generated_at`, `environment_snapshot_id` nullable, `forecast_run_id` nullable, `rule_set_version`, `status`, `timezone`, `created_at`.

### 3.11 `recommendations`

`id`, `daily_plan_id`, `household_id`, `rule_id`, `rule_version`, `category`, `priority`, `action_text`, `reason_text`, `target_group` nullable, `source_refs` jsonb, `input_summary` jsonb (minimized), `valid_from`, `expires_at`, `status`, `created_at`.

Store only the minimum input summary needed for auditability; avoid copying full household profiles into each row.

### 3.12 `activity_events`

`id`, `household_id`, `recommendation_id`, `event_type` (`accepted`, `dismissed`, `completed`, `rescheduled`), `event_at`, `metadata` jsonb constrained to an allowlist.

### 3.13 `conversations` and `messages`

`conversations`: `id`, `household_id`, `created_by_user_id`, `title` nullable, `retention_mode`, `created_at`, `deleted_at`.

`messages`: `id`, `conversation_id`, `role`, `content`, `structured_payload` jsonb nullable, `source_refs` jsonb, `created_at`.

Conversation history is optional and subject to explicit retention controls. Do not place secrets, precise location or diagnoses in message content. Provide deletion/export handling before launch.

### 3.14 `emission_factor_versions`

`id`, `factor_key`, `mode`, `fuel_or_vehicle_class`, `geography`, `factor_value`, `unit`, `system_boundary`, `source_name`, `source_url`, `valid_from`, `valid_to` nullable, `version`, `reviewed_at`, `status`.

### 3.15 `impact_estimates`

`id`, `household_id`, `calculation_type`, `inputs` jsonb minimized, `result_value`, `result_unit`, `factor_version_id` nullable, `methodology_version`, `assumptions` jsonb, `uncertainty_note`, `calculated_at`.

## 4. Post-MVP entities

Community and notification capabilities are explicitly deferred. Potential later tables: `community_groups`, `community_memberships`, `community_reports`, `report_moderation_events`, `community_initiatives`, `initiative_participation`, `notification_preferences`, `notification_events`, `consent_records`, `privacy_requests`, `audit_events`.

These should not be added until their moderation, retention, abuse and operational policies are specified.

## 5. Relationships and ownership

- A user can belong to one or more households.
- Each household may have multiple adult account memberships.
- Household preference and data rows are scoped to one household.
- Saved location belongs to one household.
- Environmental data may be reused across households only through a provider/location cache that contains no user identity; user-facing authorization must still verify location access.
- A plan and its recommendations belong to one household.
- A conversation belongs to one household and creator.

## 6. RLS and authorization model

- Enable RLS on every table exposed through Supabase APIs.
- Policy must require an active `household_memberships` row for `auth.uid()` and the target `household_id`.
- Writes must check role/ownership; a viewer (if introduced) must not mutate household settings.
- User-specific conversations also validate `created_by_user_id` or explicitly authorized household role.
- Provider cache tables should not be directly exposed through public Supabase APIs; access them through controlled backend paths.
- FastAPI must perform explicit ownership checks even when RLS is enabled.
- Never use a service-role key in the browser. Service-role access bypasses RLS and must be tightly scoped server-side.
- Add automated negative tests for cross-household reads, inserts, updates and deletes.

## 7. Indexes and constraints

Recommended indexes:

- `household_memberships(user_id, household_id)` unique.
- `saved_locations(household_id, is_primary)`.
- `environment_snapshots(location_id, observed_at DESC)`.
- `forecast_runs(location_id, fetched_at DESC)`.
- `forecast_points(forecast_run_id, valid_at, parameter)` unique where appropriate.
- `daily_plans(household_id, plan_date)` unique for active plan version or indexed for history.
- `recommendations(household_id, status, expires_at)`.
- `messages(conversation_id, created_at)`.
- `impact_estimates(household_id, calculated_at DESC)`.

Use `CHECK` constraints for non-negative distance, positive dimensions, allowed roles/status values, plausible coordinate ranges and valid time windows. Do not rely solely on frontend validation.

## 8. Retention and deletion planning

Before launch, define retention periods by data class:

| Data class | Proposed treatment |
|---|---|
| Account/profile | Retain while account active; delete/anonymize on valid request subject to legal obligations |
| Precise location | Avoid in MVP; if enabled, short retention and explicit purpose/consent |
| Coarse saved locality | Retain while needed for user-configured service; user can remove |
| Environmental provider cache | No personal identifiers; TTL based on provider and use case |
| Plans/recommendations | User-accessible history with deletion controls |
| Conversation text | Off/short-retention option; user-initiated deletion |
| Security logs | Minimized, access-controlled, fixed retention with legal review |

Exact retention duration requires product, security and legal review before Phase 17. Avoid promising deletion from immutable backups until backup expiry and restoration behaviour are defined.

## 9. Migration approach

- Use version-controlled SQL migrations.
- Apply migrations in CI to a disposable test database.
- Review `EXPLAIN` plans for expensive queries before production.
- Use additive, backward-compatible schema changes where possible.
- Include rollback/forward-repair notes for each migration.
- Seed only controlled reference data (e.g. pollutant enum labels) in deployment; never seed fake live readings.
