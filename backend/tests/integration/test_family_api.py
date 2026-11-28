from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "6a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
HID = "6a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"


async def test_family_endpoints_require_auth(client: httpx.AsyncClient) -> None:
    resp1 = await client.get("/api/v1/family/protection")
    assert resp1.status_code == 401

    resp2 = await client.patch("/api/v1/family/preferences", json={})
    assert resp2.status_code == 401

    resp3 = await client.get("/api/v1/family/recommendations")
    assert resp3.status_code == 401


async def test_get_family_protection_success(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    hh_row = {
        "id": HID,
        "display_name": "Sinha Family",
        "timezone": "Asia/Kolkata",
        "created_at": "2026-11-25T08:00:00+00:00",
        "updated_at": "2026-11-25T08:00:00+00:00",
        "household_memberships": [{"user_id": USER, "role": "owner"}],
        "household_preferences": {
            "member_groups": {"adults": 2, "children": 1, "older_adults": 1},
            "activity_preferences": {
                "morning_exercise": True,
                "work_commute": True,
                "school_commute": True,
                "grocery_trips": True,
                "other": [],
            },
            "monthly_budget_inr": 5000,
            "preferred_language": "en",
            "conservative_guidance": False,
        },
        "saved_locations": [
            {
                "id": str(uuid.uuid4()),
                "label": "Home",
                "locality": "Sector 62",
                "city": "Noida",
                "region": "Uttar Pradesh",
                "country_code": "IN",
                "latitude": 28.62,
                "longitude": 77.36,
                "latitude_rounded": 28.62,
                "longitude_rounded": 77.36,
                "precision_level": "locality",
                "is_primary": True,
                "updated_at": "2026-11-25T08:00:00+00:00",
            }
        ],
        "commute_profiles": None,
    }

    mock_api.get(url__startswith=f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[hh_row])
    )
    mock_api.get(url__startswith=f"{REST}/household_memberships").mock(
        return_value=httpx.Response(200, json=[{"household_id": HID}])
    )
    mock_api.get(url__startswith=f"{REST}/household_preferences").mock(
        return_value=httpx.Response(200, json=[{"conservative_guidance": False}])
    )

    # Mock Open-Meteo Air Quality
    times = [f"2026-11-28T{h:02d}:00" for h in range(24)]
    pm25_vals = [140.0] * 24
    mock_aq_response = {
        "hourly": {
            "time": times,
            "pm2_5": pm25_vals,
            "pm10": [220.0] * 24,
        }
    }
    mock_api.get("https://air-quality-api.open-meteo.com/v1/air-quality").mock(
        return_value=httpx.Response(200, json=mock_aq_response)
    )

    # Mock Open-Meteo Weather
    mock_weather_response = {
        "current": {
            "temperature_2m": 22.5,
            "relative_humidity_2m": 65,
            "precipitation": 0.0,
            "wind_speed_10m": 5.2,
            "wind_direction_10m": 180,
        },
        "hourly": {
            "time": times,
            "temperature_2m": [20.0] * 24,
            "relative_humidity_2m": [60] * 24,
            "precipitation": [0.0] * 24,
            "wind_speed_10m": [5.0] * 24,
            "wind_direction_10m": [180] * 24,
        },
    }
    mock_api.get("https://api.open-meteo.com/v1/forecast").mock(
        return_value=httpx.Response(200, json=mock_weather_response)
    )

    resp = await client.get("/api/v1/family/protection", headers=headers)
    assert resp.status_code == 200
    data = resp.json()

    assert data["household_id"] == HID
    assert data["active_member_groups"]["children"] == 1
    assert data["active_member_groups"]["older_adults"] == 1
    assert data["conservative_guidance_active"] is False

    # Check child recommendations exist
    chd_recs = data["group_recommendations"]["children"]
    assert len(chd_recs) >= 1
    assert any("Pediatric" in r["title"] or "Outdoor Play" in r["title"] for r in chd_recs)

    # Check older adult recommendations exist
    eld_recs = data["group_recommendations"]["older_adults"]
    assert len(eld_recs) >= 1

    # Check general household recommendations exist
    gen_recs = data["group_recommendations"]["general_household"]
    assert len(gen_recs) >= 1

    assert len(data["today_priorities"]) >= 2
    assert "not clinical advice" in data["disclaimer"]


async def test_update_family_preferences(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    mock_api.get(url__startswith=f"{REST}/household_memberships").mock(
        return_value=httpx.Response(200, json=[{"household_id": HID}])
    )
    mock_api.patch(url__startswith=f"{REST}/household_preferences").mock(
        return_value=httpx.Response(200, json=[])
    )

    payload = {
        "member_groups": {"adults": 3, "children": 2, "older_adults": 1},
        "conservative_guidance": True,
    }
    resp = await client.patch("/api/v1/family/preferences", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "success"
    assert "conservative_guidance" in data["updated_fields"]
    assert "member_groups" in data["updated_fields"]


async def test_filter_family_recommendations(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    hh_row = {
        "id": HID,
        "display_name": "Sinha Family",
        "timezone": "Asia/Kolkata",
        "created_at": "2026-11-25T08:00:00+00:00",
        "updated_at": "2026-11-25T08:00:00+00:00",
        "household_memberships": [{"user_id": USER, "role": "owner"}],
        "household_preferences": {
            "member_groups": {"adults": 2, "children": 1, "older_adults": 0},
            "activity_preferences": {},
            "preferred_language": "en",
        },
        "saved_locations": [
            {
                "id": str(uuid.uuid4()),
                "label": "Home",
                "locality": "Noida",
                "city": "Noida",
                "region": "Uttar Pradesh",
                "country_code": "IN",
                "latitude_rounded": 28.57,
                "longitude_rounded": 77.32,
                "precision_level": "locality",
                "is_primary": True,
                "updated_at": "2026-11-25T08:00:00+00:00",
            }
        ],
    }

    mock_api.get(url__startswith=f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[hh_row])
    )
    mock_api.get(url__startswith=f"{REST}/household_memberships").mock(
        return_value=httpx.Response(200, json=[{"household_id": HID}])
    )
    mock_api.get(url__startswith=f"{REST}/household_preferences").mock(
        return_value=httpx.Response(200, json=[{"conservative_guidance": False}])
    )

    times = [f"2026-11-28T{h:02d}:00" for h in range(24)]
    mock_aq_response = {
        "hourly": {
            "time": times,
            "pm2_5": [110.0] * 24,
            "pm10": [180.0] * 24,
        }
    }
    mock_api.get("https://air-quality-api.open-meteo.com/v1/air-quality").mock(
        return_value=httpx.Response(200, json=mock_aq_response)
    )

    mock_weather_response = {
        "current": {
            "temperature_2m": 22.0,
            "relative_humidity_2m": 60,
            "precipitation": 0.0,
            "wind_speed_10m": 4.0,
            "wind_direction_10m": 120,
        },
        "hourly": {
            "time": times,
            "temperature_2m": [22.0] * 24,
            "relative_humidity_2m": [60] * 24,
            "precipitation": [0.0] * 24,
            "wind_speed_10m": [4.0] * 24,
            "wind_direction_10m": [120] * 24,
        },
    }
    mock_api.get("https://api.open-meteo.com/v1/forecast").mock(
        return_value=httpx.Response(200, json=mock_weather_response)
    )

    resp = await client.get("/api/v1/family/recommendations?target_group=children", headers=headers)
    assert resp.status_code == 200
    cards = resp.json()
    assert isinstance(cards, list)
    assert len(cards) >= 1
    for c in cards:
        assert c["target_group"] == "children"
