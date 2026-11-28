from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "7a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
HID = "7a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"


async def test_generate_daily_plan_requires_auth(client: httpx.AsyncClient) -> None:
    resp = await client.post("/api/v1/plans/daily", json={})
    assert resp.status_code == 401


async def test_get_daily_plan_requires_auth(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/plans/daily")
    assert resp.status_code == 401


async def test_generate_daily_plan_no_household_404(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[]))

    headers = {"Authorization": f"Bearer {token}"}
    resp = await client.post("/api/v1/plans/daily", json={}, headers=headers)
    assert resp.status_code == 404
    assert "No household profile found" in resp.json()["error"]["message"]


async def test_generate_and_get_daily_plan_success(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)

    hh_row = {
        "id": HID,
        "display_name": "Sinha Residence",
        "timezone": "Asia/Kolkata",
        "created_at": "2026-11-25T08:00:00+00:00",
        "updated_at": "2026-11-25T08:00:00+00:00",
        "household_memberships": [{"user_id": USER, "role": "owner"}],
        "household_preferences": {
            "member_groups": {"adults": 2, "children": 1, "older_adults": 0},
            "activity_preferences": {
                "morning_exercise": True,
                "work_commute": True,
                "grocery_trips": True,
                "other": [],
            },
            "monthly_budget_inr": 4000,
            "preferred_language": "en",
        },
        "saved_locations": [
            {
                "id": str(uuid.uuid4()),
                "label": "Connaught Place",
                "locality": "Connaught Place",
                "city": "New Delhi",
                "region": "Delhi",
                "country_code": "IN",
                "latitude": 28.6315,
                "longitude": 77.2167,
                "latitude_rounded": 28.63,
                "longitude_rounded": 77.22,
                "precision_level": "locality",
                "is_primary": True,
                "updated_at": "2026-11-25T08:00:00+00:00",
            }
        ],
        "commute_profiles": None,
    }

    # Mock PostgREST household endpoint
    def households_handler(request: httpx.Request) -> httpx.Response:
        url_str = str(request.url)
        if "id=eq." in url_str:
            return httpx.Response(200, json=[hh_row])
        return httpx.Response(200, json=[{"id": HID, "display_name": "Sinha Residence"}])

    mock_api.get(url__startswith=f"{REST}/households").mock(side_effect=households_handler)

    # Mock Open-Meteo Air Quality forecast API
    times = [f"2026-11-28T{h:02d}:00" for h in range(24)]
    pm25_vals = [
        180.0,
        190.0,
        200.0,
        210.0,
        220.0,
        240.0,
        260.0,
        250.0,  # 00-07 morning peak
        230.0,
        200.0,
        150.0,
        110.0,
        85.0,
        80.0,
        90.0,
        100.0,  # 08-15 midday minimum
        130.0,
        160.0,
        190.0,
        220.0,
        230.0,
        220.0,
        200.0,
        190.0,  # 16-23 evening peak
    ]
    mock_aq_response = {
        "hourly": {
            "time": times,
            "pm2_5": pm25_vals,
            "pm10": [v * 1.6 for v in pm25_vals],
        }
    }
    mock_api.get("https://air-quality-api.open-meteo.com/v1/air-quality").mock(
        return_value=httpx.Response(200, json=mock_aq_response)
    )

    # Mock daily_plans PATCH and POST in Supabase
    mock_api.patch(f"{REST}/daily_plans").mock(return_value=httpx.Response(200, json=[]))
    mock_api.post(f"{REST}/daily_plans").mock(return_value=httpx.Response(201, json=[]))
    mock_api.post(f"{REST}/activity_events").mock(return_value=httpx.Response(201, json=[]))

    headers = {"Authorization": f"Bearer {token}"}
    payload = {"plan_date": "2026-11-28"}

    resp = await client.post("/api/v1/plans/daily", json=payload, headers=headers)
    assert resp.status_code == 201
    data = resp.json()

    assert data["household_id"] == HID
    assert data["plan_date"] == "2026-11-28"
    assert data["status"] == "active"
    assert len(data["activities"]) >= 3

    # Verify activity scheduling intelligence
    types = [a["activity_type"] for a in data["activities"]]
    assert "morning_exercise" in types
    assert "work_commute" in types
    assert "ventilation" in types

    # Midday ventilation pulse should be scheduled during lower exposure window (e.g., 12-14)
    vent_activity = next(a for a in data["activities"] if a["activity_type"] == "ventilation")
    assert "Midday" in vent_activity["title"]
    assert vent_activity["forecast_pm25"] <= 90.0


async def test_update_activity_status_api(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    act_id = str(uuid.uuid4())
    now_iso = "2026-11-28T05:30:00+00:00"

    mock_row = {
        "id": act_id,
        "daily_plan_id": str(uuid.uuid4()),
        "activity_type": "morning_exercise",
        "title": "Morning Walk",
        "description": "Shifted morning workout",
        "original_time": now_iso,
        "suggested_start": now_iso,
        "suggested_end": now_iso,
        "forecast_pm25": 110.0,
        "forecast_aqi_category": "Poor",
        "reason": "Avoid peak inversion smog",
        "action_status": "accepted",
        "rule_id": "RULE_OA_001_v1",
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    mock_api.patch(url__startswith=f"{REST}/activity_events").mock(
        return_value=httpx.Response(200, json=[mock_row])
    )

    headers = {"Authorization": f"Bearer {token}"}
    payload = {"action_status": "accepted"}

    resp = await client.patch(f"/api/v1/plans/activities/{act_id}", json=payload, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["action_status"] == "accepted"
    assert resp.json()["id"] == act_id
