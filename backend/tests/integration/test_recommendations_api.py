from __future__ import annotations

import httpx


async def test_list_rules_endpoint(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/recommendations/rules")
    assert resp.status_code == 200
    rules = resp.json()
    assert isinstance(rules, list)
    assert len(rules) >= 7
    ids = [r["rule_id"] for r in rules]
    assert "RULE_OA_001_v1" in ids


async def test_evaluate_endpoint_explicit_aqi(client: httpx.AsyncClient) -> None:
    payload = {
        "aqi": 320,
        "pm2_5": 190.0,
        "member_groups": {
            "adults": 2,
            "children": 1,
            "older_adults": 1,
        },
        "activity_preferences": {
            "morning_exercise": True,
            "evening_exercise": False,
            "work_commute": True,
            "school_commute": True,
            "grocery_trips": True,
            "other": [],
        },
        "has_commute": True,
        "monthly_budget_inr": 2500,
    }
    resp = await client.post("/api/v1/recommendations/evaluate", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["aqi_used"] == 320
    assert data["aqi_category_used"] == "Very Poor"
    assert data["rules_matched_count"] >= 4
    assert len(data["input_context_hash"]) == 64
    assert "CPCB" in data["disclaimer"]


async def test_evaluate_missing_aqi_and_location(client: httpx.AsyncClient) -> None:
    resp = await client.post("/api/v1/recommendations/evaluate", json={})
    assert resp.status_code == 400
    assert (
        "Air Quality Index (AQI) or valid coordinates are required"
        in resp.json()["error"]["message"]
    )


async def test_evaluate_invalid_token_fails_closed(client: httpx.AsyncClient) -> None:
    # An invalid or forged Bearer token must raise 401, not silently fall back to anonymous
    headers = {"Authorization": "Bearer invalid.fake.token"}
    resp = await client.post("/api/v1/recommendations/evaluate", json={"aqi": 300}, headers=headers)
    assert resp.status_code == 401
    assert "Invalid or expired authentication credentials" in resp.json()["error"]["message"]


async def test_rules_content_updated_guidance(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/recommendations/rules")
    assert resp.status_code == 200
    rules_by_id = {r["rule_id"]: r for r in resp.json()}

    vt_rule = rules_by_id.get("RULE_VT_001_v1")
    assert vt_rule is not None
    assert "CO2" in vt_rule["recommendation"]["limitations"]
    assert "inversion" in vt_rule["recommendation"]["headline"].lower()

    hp_rule = rules_by_id.get("RULE_HP_001_v1")
    assert hp_rule is not None
    assert "BIS IS 9473" in hp_rule["recommendation"]["headline"]
