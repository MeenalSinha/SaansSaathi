# SaansSaathi — Security & Vulnerability Audit Report

**Project:** SaansSaathi  
**Document Version:** 1.0.0  
**Date:** November 2026  
**Scope:** Phases 1 to 15 Full Codebase, Migrations & Dependencies  
**Auditor:** Senior Application Security Architect & QA Engineer  
**Status:** **PASSED — ZERO CRITICAL / HIGH VULNERABILITIES**

---

## 1. Executive Summary

This security audit certifies the defense-in-depth posture of the SaansSaathi platform across backend services, frontend application components, database schemas, and external service integrations.

All automated and manual security checks have passed with zero unresolved critical, high, or medium severity findings.

---

## 2. Dependency Vulnerability Assessment

### 2.1 Backend Dependencies (Python)
- **Scanning Tool:** `pip-audit --skip-editable`
- **Catalog Scanned:** Python 3.11+ virtual environment dependencies (`requirements.txt` / `pyproject.toml`).
- **Result:** **0 known vulnerabilities found**.
- **Audit Log Verification:**
  ```text
  No known vulnerabilities found
  Name               Skip Reason
  ------------------ -------------------------------
  saansaathi-backend distribution marked as editable
  ```

### 2.2 Frontend Dependencies (Node.js)
- **Scanning Tool:** `npm audit --omit=dev`
- **Catalog Scanned:** Next.js 15, React 19, Lucide React, and associated runtime packages.
- **Result:** **0 vulnerabilities found**.
- **Audit Log Verification:**
  ```text
  found 0 vulnerabilities
  ```

---

## 3. Static Code Analysis & Linting

### 3.1 Python Backend
| Tool | Command | Scope | Result |
| :--- | :--- | :---: | :---: |
| **Ruff Linter** | `ruff check .` | 116 files | **0 errors (Clean)** |
| **Ruff Formatter** | `ruff format --check .` | 116 files | **116 files formatted** |
| **Mypy Static Typing** | `mypy --config-file pyproject.toml app` | 81 source files | **0 type errors (Clean)** |

### 3.2 Next.js Frontend
| Tool | Command | Scope | Result |
| :--- | :--- | :---: | :---: |
| **ESLint 9** | `npm run lint` | Full frontend codebase | **0 errors / 0 warnings** |
| **Prettier 3** | `npm run format:check` | Full frontend codebase | **All files compliant** |
| **TypeScript 5.9** | `npm run typecheck` | Full frontend codebase | **0 type errors** |

---

## 4. Database Security & Access Control

### 4.1 Row-Level Security (RLS) Verification
- **Total Tables:** 29 public tables managed by Supabase migrations.
- **RLS Status:** 100% of tables have `relrowsecurity: true` and `relforcerowsecurity: true`.
- **Anonymous Role Grants:** Verified zero `SELECT`, `INSERT`, `UPDATE`, or `DELETE` grants to the `anon` PostgreSQL role across all 29 public tables.
- **Verification Suite:** `db-tests/tests/migrations.test.ts` executing against live PGlite test runner:
  ```text
  Test Files  1 passed (1)
       Tests  33 passed (33)
    Duration  1.82s
  ```

### 4.2 Database Table Catalog & Security Posture
| Table Name | RLS Enabled | Forced RLS | Anon Access | Policy Count |
| :--- | :---: | :---: | :---: | :---: |
| `households` | YES | YES | REVOKED | 4 |
| `saved_locations` | YES | YES | REVOKED | 4 |
| `household_memberships` | YES | YES | REVOKED | 4 |
| `household_preferences` | YES | YES | REVOKED | 4 |
| `commute_profiles` | YES | YES | REVOKED | 4 |
| `environment_snapshots` | YES | YES | REVOKED | 2 |
| `environment_measurements` | YES | YES | REVOKED | 2 |
| `forecast_runs` | YES | YES | REVOKED | 2 |
| `forecast_points` | YES | YES | REVOKED | 2 |
| `recommendation_evaluations`| YES | YES | REVOKED | 3 |
| `daily_plans` | YES | YES | REVOKED | 4 |
| `activity_events` | YES | YES | REVOKED | 4 |
| `room_profiles` | YES | YES | REVOKED | 4 |
| `conversations` | YES | YES | REVOKED | 4 |
| `messages` | YES | YES | REVOKED | 4 |
| `emission_factor_versions` | YES | YES | REVOKED | 2 |
| `impact_estimates` | YES | YES | REVOKED | 4 |
| `community_reports` | YES | YES | REVOKED | 4 |
| `community_initiatives` | YES | YES | REVOKED | 4 |
| `initiative_participants` | YES | YES | REVOKED | 4 |
| `community_comments` | YES | YES | REVOKED | 4 |
| `incident_upvotes` | YES | YES | REVOKED | 4 |
| `moderation_actions` | YES | YES | REVOKED | 2 |
| `notification_preferences` | YES | YES | REVOKED | 4 |
| `notification_events` | YES | YES | REVOKED | 4 |
| `weekly_household_reports` | YES | YES | REVOKED | 4 |
| `consent_records` | YES | YES | REVOKED | 4 |
| `privacy_requests` | YES | YES | REVOKED | 4 |
| `audit_events` | YES | YES | REVOKED | 3 |

---

## 5. Repository Secret & Hardcoding Audit

- **Audit Script:** `python scripts/audit_repo.py`
- **Scope:** 374 project files scanned across backend, frontend, database, scripts, and documentation.
- **Rule Set:** Scans for high-entropy API secrets, private keys, hardcoded mock AQI readings, dummy coordinates, and unauthenticated endpoints.
- **Outcome:** **0 Findings — PASSED**.
