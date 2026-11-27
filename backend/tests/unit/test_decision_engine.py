from __future__ import annotations

from app.services.decision_engine import DecisionEngine


def test_engine_loads_rules() -> None:
    engine = DecisionEngine()
    rules = engine.rules
    assert len(rules) >= 7

    rule_ids = {r["rule_id"] for r in rules}
    assert "RULE_OA_001_v1" in rule_ids
    assert "RULE_OA_002_v1" in rule_ids
    assert "RULE_CM_001_v1" in rule_ids
    assert "RULE_ISC_001_v1" in rule_ids
    assert "RULE_VT_001_v1" in rule_ids
    assert "RULE_HP_001_v1" in rule_ids
    assert "RULE_BC_001_v1" in rule_ids

    # Check sorting: highest priority first
    priorities = [int(r.get("priority", 0)) for r in rules]
    assert priorities == sorted(priorities, reverse=True)


def test_deterministic_hash_consistency() -> None:
    context = {"aqi": 250, "has_children": True, "has_commute": True}
    h1 = DecisionEngine.compute_context_hash(context)
    h2 = DecisionEngine.compute_context_hash(context)
    assert h1 == h2
    assert len(h1) == 64


def test_vulnerable_rule_targeting() -> None:
    engine = DecisionEngine()

    # Case A: AQI 180, household with children -> RULE_OA_002_v1 matches!
    context_with_kids = {
        "aqi": 180,
        "has_children": True,
        "has_older_adults": False,
        "is_vulnerable": True,
    }
    recs, _, _, _ = engine.evaluate(context_with_kids)
    matched_ids = {r.rule_id for r in recs}
    assert "RULE_OA_002_v1" in matched_ids

    # Case B: AQI 180, adult-only household -> RULE_OA_002_v1 does NOT match!
    context_adults_only = {
        "aqi": 180,
        "has_children": False,
        "has_older_adults": False,
        "is_vulnerable": False,
    }
    recs_adults, _, _, _ = engine.evaluate(context_adults_only)
    matched_adults_ids = {r.rule_id for r in recs_adults}
    assert "RULE_OA_002_v1" not in matched_adults_ids


def test_severe_smog_evaluation() -> None:
    engine = DecisionEngine()
    context = {
        "aqi": 340,
        "pm2_5": 210.0,
        "has_children": True,
        "has_commute": True,
        "activity_flags": ["morning_exercise"],
    }
    recs, _, _eval_count, match_count = engine.evaluate(context)
    assert match_count >= 5
    matched_ids = {r.rule_id for r in recs}

    assert "RULE_OA_001_v1" in matched_ids  # outdoor exercise reschedule
    assert "RULE_OA_002_v1" in matched_ids  # children/vulnerable caution
    assert "RULE_CM_001_v1" in matched_ids  # commute exposure
    assert "RULE_ISC_001_v1" in matched_ids  # indoor emission source control
    assert "RULE_VT_001_v1" in matched_ids  # ventilation window sealing
    assert "RULE_HP_001_v1" in matched_ids  # certified N95 masks
