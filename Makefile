.PHONY: install dev-api dev-web test lint typecheck audit gen-api

install:
	cd backend && python3 -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"
	cd frontend && npm ci
	cd db-tests && npm ci

dev-api:
	cd backend && . .venv/bin/activate && uvicorn app.main:build_app --factory --reload --host $${APP_HOST:-127.0.0.1} --port $${APP_PORT:-8000}

dev-web:
	cd frontend && npm run dev

lint:
	cd backend && . .venv/bin/activate && ruff check . && ruff format --check .
	cd frontend && npm run lint && npm run format:check

typecheck:
	cd backend && . .venv/bin/activate && mypy
	cd frontend && npm run typecheck

test:
	cd backend && . .venv/bin/activate && pytest
	cd frontend && npm test
	cd db-tests && npm test

audit:
	python3 scripts/audit_repo.py

gen-api:
	cd frontend && npm run gen:api
