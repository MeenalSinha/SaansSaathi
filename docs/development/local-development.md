# Local development

| Task | Command |
|---|---|
| Run API with reload | `make dev-api` |
| Run web | `make dev-web` |
| Lint everything | `make lint` |
| Type-check | `make typecheck` |
| All tests | `make test` |
| Secret/hardcoding audit | `make audit` |
| Regenerate API types after changing backend schemas | `make gen-api` (commit `frontend/src/lib/api/schema.d.ts`; CI fails if stale) |
| Playwright (public specs) | `cd frontend && npx playwright install chromium && npm run test:e2e` |
| Playwright (full journey) | `E2E_AUTH=1 npm run test:e2e` against a configured Supabase project |

API docs (Swagger UI): `/api/v1/docs`; schema: `/api/v1/openapi.json`. System status UI: `/status`.

Conventions: UI copy only in `frontend/messages`; colours/spacing only via tokens; enums and limits only in the backend (`domain/vocab.py`, settings); no web storage; new tables need RLS in the same migration plus tests.
