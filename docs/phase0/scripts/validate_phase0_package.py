"""Lightweight structural validation for the SaansSaathi Phase 0 planning pack.

Run from the package root:
    python scripts/validate_phase0_package.py

This checks package completeness, JSON/YAML syntax and local Markdown links.
It does not validate external URLs, legal interpretations, provider connectivity,
or Mermaid rendering.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = [
    "README.md",
    "docs/00_phase0_summary.md",
    "docs/01_product_requirements_document.md",
    "docs/02_software_requirements_specification.md",
    "docs/03_system_architecture.md",
    "docs/04_user_journeys.md",
    "docs/05_database_design.md",
    "docs/06_api_integration_plan.md",
    "docs/07_environmental_calculation_methodology.md",
    "docs/08_security_privacy_and_safety.md",
    "docs/09_mvp_scope_and_prioritization.md",
    "docs/10_risk_register.md",
    "docs/11_traceability_and_acceptance_matrix.md",
    "docs/12_phase_zero_exit_checklist.md",
    "docs/13_assumption_and_open_question_log.md",
    "references/source_register.md",
]

errors: list[str] = []
for rel in REQUIRED:
    if not (ROOT / rel).is_file():
        errors.append(f"Missing required file: {rel}")

schemas: dict[str, dict] = {}
for path in sorted((ROOT / "schemas").glob("*.json")):
    try:
        schemas[path.name] = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:  # pragma: no cover - diagnostic
        errors.append(f"Invalid JSON {path.relative_to(ROOT)}: {exc}")

try:
    from jsonschema import Draft202012Validator  # type: ignore

    for name, schema in schemas.items():
        try:
            Draft202012Validator.check_schema(schema)
        except Exception as exc:
            errors.append(f"Invalid JSON Schema {name}: {exc}")
except ImportError:
    print("NOTE: jsonschema is not installed; JSON Schema meta-validation skipped.")

try:
    import yaml  # type: ignore

    for path in [ROOT / "config/provider_registry.yaml", ROOT / "templates/recommendation_rule_template.yaml"]:
        try:
            yaml.safe_load(path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"Invalid YAML {path.relative_to(ROOT)}: {exc}")
except ImportError:
    print("NOTE: PyYAML is not installed; YAML syntax check skipped.")

# Check relative markdown links, ignoring external URLs and anchors.
link_re = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
for md in ROOT.rglob("*.md"):
    text = md.read_text(encoding="utf-8")
    for target in link_re.findall(text):
        target = target.strip().split("#", 1)[0]
        if not target or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", target):
            continue
        candidate = (md.parent / target).resolve()
        if not candidate.exists():
            errors.append(f"Broken local Markdown link in {md.relative_to(ROOT)}: {target}")

# Basic content checks to protect core safety decisions from accidental removal.
required_phrases = {
    "docs/07_environmental_calculation_methodology.md": [
        "not** inhaled dose", "maximum valid sub-index", "ozone-generating", "system boundary"
    ],
    "docs/08_security_privacy_and_safety.md": [
        "service-role", "cross-household", "diagnosis", "precise location"
    ],
    "docs/06_api_integration_plan.md": [
        "forecast is not a station observation", "licence", "stale"
    ],
}
for rel, phrases in required_phrases.items():
    content = (ROOT / rel).read_text(encoding="utf-8").lower()
    for phrase in phrases:
        if phrase.lower() not in content:
            errors.append(f"Required safety/quality phrase missing from {rel}: {phrase}")

if errors:
    print("PHASE 0 PACKAGE VALIDATION: FAIL")
    for item in errors:
        print(f"- {item}")
    sys.exit(1)

print("PHASE 0 PACKAGE VALIDATION: PASS")
print(f"Package root: {ROOT}")
print(f"Markdown files: {len(list(ROOT.rglob('*.md')))}")
print(f"JSON schemas: {len(list((ROOT / 'schemas').glob('*.json')))}")
print(f"Mermaid diagrams: {len(list((ROOT / 'diagrams').glob('*.mmd')))}")
print("Note: external URLs, live APIs, legal interpretation and diagram rendering require separate review.")
