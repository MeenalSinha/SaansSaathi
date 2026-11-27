# Current system architecture (Phases 1-3)

```text
Browser (Next.js, React)
   |  Supabase Auth only (email+password, PKCE e-mail links); session in SSR-managed cookies
   |  Bearer access token
   v
FastAPI  /api/v1  (verifies JWT via JWKS; derives identity from `sub`)
   |  user's JWT + anon key (never the service-role key)      \
   v                                                            \--> Open-Meteo Geocoding (location search)
Supabase PostgREST -> PostgreSQL with Row Level Security
```

- **Modular monolith** (ADR-001): one deployable backend with `api -> services -> repositories -> integrations` layering.
- **Two security layers**: backend authorisation checks and database RLS. Either alone must deny cross-household access.
- **Service-role key**: used only by `POST /account/delete`, and only when configured.
- **Environmental data, Gemini, notifications**: not present. Configuration slots exist but nothing reads them.

Key decisions are in `docs/adr/ADR-005-phase3-implementation-decisions.md`.
