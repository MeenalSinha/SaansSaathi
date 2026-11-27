# Backend architecture

| Layer | Responsibility |
|---|---|
| `api/v1/endpoints` | HTTP shape only: parse, call a service, wrap in the envelope |
| `services` | Use-cases, business limits, authorisation checks, completion calculation |
| `repositories` | PostgREST queries/RPC calls with the caller's token |
| `integrations` | Supabase REST client, Open-Meteo geocoding adapter |
| `core` | Validated settings, JWT verification, logging, exception types and handlers |

- **Responses**: `{ "data": ..., "meta": { "request_id" } }`; errors `{ "error": { "code", "message", "request_id", "details" } }`. Internal text and upstream payloads are never returned.
- **Configuration**: `pydantic-settings`; staging/production fail at startup if Supabase or CORS settings are missing, wildcard CORS is rejected, symmetric JWT algorithms are rejected. Optional capabilities stay `None`.
- **Observability**: JSON logs with `request_id` (accepted from `X-Request-ID` only if it matches a safe pattern, otherwise generated).
- **Health**: `/health/live` (process) and `/health/ready` (JWKS + a migration-provided `readiness_probe()` RPC). Not-ready returns 503 with coarse statuses only.
- **Geocoding**: query validation, per-user rate limit, retry on timeout/5xx, deduplication by provider id and by (name, region, rounded coordinates), mapping to suggested `city`/`locality`.
- **Coordinates** are rounded server-side to `LOCATION_COORDINATE_DECIMALS` before persistence, regardless of what the client sends.
