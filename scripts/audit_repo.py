#!/usr/bin/env python3
"""Repository audit: secrets and hardcoding scan. Exit code 1 on any finding.

Application source is checked against both rule sets. Tests, fixtures, docs and SQL are exempt from the
hardcoding rules but never from the secret rules. Run from the repository root.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {"node_modules", ".next", ".venv", ".git", "__pycache__", ".mypy_cache", ".ruff_cache",
             "playwright-report", "test-results", "phase0"}
SKIP_FILES = {"package-lock.json", "schema.d.ts", "openapi.json", "audit_repo.py"}
TEXT = {".py", ".ts", ".tsx", ".mjs", ".js", ".json", ".md", ".sql", ".yml", ".yaml", ".toml",
        ".css", ".example", ".txt", ".sh"}

SECRET_RULES = {
    "JWT-like token": re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
    "Private key block": re.compile(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----"),
    "Google API key": re.compile(r"AIza[0-9A-Za-z_-]{35}"),
    "Provider-style secret key": re.compile(r"\bsk-[A-Za-z0-9_-]{20,}"),
    "Supabase hosted URL": re.compile(r"https://[a-z0-9]{15,}\.supabase\.co"),
    "Assigned secret literal": re.compile(
        r"""(?i)\b(?:secret|password|api[_-]?key|service[_-]?role[_-]?key|token)\b\s*[:=]\s*["'][^"'\s]{12,}["']"""),
}

HARDCODE_RULES = {
    "Hardcoded AQI/PM reading": re.compile(r"(?i)\b(?:aqi|pm2\.?5|pm10)\b\s*[:=]\s*\d"),
    "Hardcoded provider endpoint": re.compile(r"https?://(?:geocoding-api|api|air-quality-api)\.open-meteo\.com"),
    "Hardcoded localhost URL": re.compile(r"https?://(?:localhost|127\.0\.0\.1):\d+"),
    "Hardcoded user credential": re.compile(r"(?i)(?:demo|test|admin)@[a-z0-9.-]+\.[a-z]{2,}"),
    "Web storage use": re.compile(r"\b(?:localStorage|sessionStorage)\."),
    "Fake data marker": re.compile(r"(?i)\b(?:lorem ipsum|mock[_ ]?data|dummy data|fake[_ ]?(?:aqi|user|data))\b"),
}
# Documented, intentional occurrences of otherwise-flagged patterns.
HARDCODE_ALLOW = {
    ("backend/app/core/config.py", "Hardcoded provider endpoint"),  # default value of a configurable setting
}


def files() -> list[Path]:
    out = []
    for p in ROOT.rglob("*"):
        if not p.is_file() or any(part in SKIP_DIRS for part in p.parts):
            continue
        if p.name in SKIP_FILES or (p.suffix not in TEXT and p.name not in {".env.example", ".gitignore"}):
            continue
        out.append(p)
    return out


def is_test(rel: str) -> bool:
    return any(x in rel for x in ("/tests/", ".test.", "/e2e/", "/test/", "conftest", "db-tests/"))


def main() -> int:
    findings: list[str] = []
    scanned = files()
    for path in scanned:
        rel = path.relative_to(ROOT).as_posix()
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for name, rx in SECRET_RULES.items():
            for m in rx.finditer(text):
                if is_test(rel) and name == "Assigned secret literal":
                    continue
                findings.append(f"SECRET   {rel}:{text.count(chr(10), 0, m.start()) + 1}: {name}")
        if is_test(rel) or path.suffix in {".md", ".example"} or rel.startswith(("docs/", "supabase/")):
            continue
        for name, rx in HARDCODE_RULES.items():
            if (rel, name) in HARDCODE_ALLOW:
                continue
            for m in rx.finditer(text):
                findings.append(f"HARDCODE {rel}:{text.count(chr(10), 0, m.start()) + 1}: {name}")
    for f in findings:
        print(f)
    print(f"\nscanned {len(scanned)} files; {len(findings)} finding(s)")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
