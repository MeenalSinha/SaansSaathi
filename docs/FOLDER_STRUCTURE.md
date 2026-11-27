# Folder structure

```text
saansaathi/
├── README.md
├── Makefile                          # install, dev, lint, typecheck, test, audit
├── .gitignore
├── .github/workflows/ci.yml          # backend, frontend, database, public e2e, security jobs
├── scripts/
│   └── audit_repo.py                 # secret and hardcoding scan (also run in CI)
│
├── backend/                          # FastAPI modular monolith
│   ├── pyproject.toml                # dependencies, ruff, mypy, pytest config
│   ├── .env.example
│   ├── app/
│   │   ├── main.py                   # application factory, lifespan, CORS, middleware
│   │   ├── export_openapi.py         # feeds frontend type generation
│   │   ├── api/
│   │   │   ├── deps.py               # auth + dependency wiring
│   │   │   └── v1/{router.py, endpoints/{health,meta,me,locations,households}.py}
│   │   ├── core/{config,security,logging,exceptions}.py
│   │   ├── domain/vocab.py           # controlled vocabularies (single source of truth)
│   │   ├── schemas/                  # Pydantic request/response models
│   │   ├── services/                 # use-cases and business rules
│   │   ├── repositories/             # PostgREST persistence (user-scoped, RLS enforced)
│   │   ├── integrations/             # Supabase REST, Open-Meteo geocoding
│   │   ├── middleware/request_context.py
│   │   └── models/                   # reserved (persistence models live in SQL migrations)
│   └── tests/{unit,integration,security}/
│
├── supabase/migrations/              # canonical SQL migrations (tables, RLS, RPCs)
├── db-tests/                         # runs the migrations on PGlite; constraint, RLS, transaction tests
│
├── frontend/
│   ├── package.json, tsconfig.json, next.config.mjs, tailwind.config.ts, eslint.config.mjs ...
│   ├── .env.example
│   ├── messages/{en,hi}/common.json # all UI copy (Hindi intentionally empty until reviewed)
│   ├── e2e/                          # Playwright specs (+ README)
│   ├── scripts/generate-api-types.mjs
│   └── src/
│       ├── middleware.ts             # session refresh + route protection
│       ├── app/
│       │   ├── layout.tsx, globals.css, error.tsx, global-error.tsx, not-found.tsx
│       │   ├── (public)/{page.tsx, status/page.tsx}
│       │   ├── (auth)/{login,signup,forgot-password,reset-password}/page.tsx
│       │   ├── (app)/{overview,household,settings,onboarding}/page.tsx
│       │   └── auth/callback/route.ts
│       ├── components/{ui/, layout/, brand-mark.tsx}
│       ├── config/{env,auth,navigation}.ts
│       ├── design/tokens.css         # design tokens (colour, type, radius, focus, motion)
│       ├── features/{auth,household,location,settings,status}/
│       ├── lib/{api/, supabase/, validation/, i18n.ts, utils.ts}
│       └── test/                     # test-only fixtures
│
└── docs/
    ├── FOLDER_STRUCTURE.md, FINAL_AUDIT_REPORT.md
    ├── architecture/  database/  development/  testing/  phase-reports/  adr/
    └── phase0/                       # untouched copy of the Phase 0 package
```
