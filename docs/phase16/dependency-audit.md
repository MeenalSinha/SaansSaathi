# Phase 16 — Dependency Audit Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Backend — Python

**Tool:** `pip-audit --skip-editable`  
**Result:** ✅ **No known vulnerabilities found**

```
Name               Skip Reason
------------------ -------------------------------
saansaathi-backend distribution marked as editable
No known vulnerabilities found
```

Note: The `saansaathi-backend` package itself is editable (development install) and was skipped.
All third-party dependencies were scanned.

**Key dependencies audited:**

| Package | Purpose | Vulnerability |
|---|---|---|
| fastapi | Web framework | None |
| pydantic | Data validation | None |
| httpx | HTTP client | None |
| google-generativeai | Gemini API | None |
| python-jose | JWT handling | None |
| respx | HTTP mocking (test) | None |
| pytest-asyncio | Async tests | None |

---

## Frontend — Node.js

**Tool:** `npm audit --omit=dev`  
**Result:** ✅ **0 vulnerabilities found**

```
found 0 vulnerabilities
```

**Key dependencies audited:**

| Package | Purpose | Vulnerability |
|---|---|---|
| next | React framework | None |
| react | UI | None |
| @supabase/supabase-js | Auth + DB client | None |
| @supabase/ssr | Server-side auth | None |
| recharts | Charts | None |
| tailwindcss (dev) | Styling (omitted from audit) | — |

---

## Recommendations

| Item | Priority | Action |
|---|---|---|
| Pin `pip-audit` and `npm audit --omit=dev` as CI gates | High | Added to `.github/workflows/ci.yml` in Phase 17 |
| Review `python-jose` for ECDSA support — consider `python-jwt` or `jwcrypto` for future | Low | Current CPCB integration uses symmetric HS256; documented |
| Enable Dependabot on GitHub repository | Medium | Phase 17 task |
