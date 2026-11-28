from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "6a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
HID = "6a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"
EID = "6a1c7a0e-dddd-4ddd-8ddd-dddddddddddd"


async def test_notification_endpoints_require_auth(client: httpx.AsyncClient) -> None:
    resp1 = await client.get("/api/v1/notifications/preferences?household_id=" + HID)
    assert resp1.status_code == 401

    resp2 = await client.get("/api/v1/notifications/inbox?household_id=" + HID)
    assert resp2.status_code == 401

    resp3 = await client.get(
        "/api/v1/notifications/reports/weekly?household_id=" + HID + "&week_start=2026-11-21"
    )
    assert resp3.status_code == 401


async def test_get_preferences_returns_defaults_when_empty(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # First GET returns empty list
    mock_api.get(f"{REST}/notification_preferences").respond(200, json=[])

    # POST returns default inserted row
    default_row = {
        "household_id": HID,
        "email_enabled": True,
        "in_app_enabled": True,
        "morning_briefing_time": "07:30:00",
        "evening_briefing_time": "19:30:00",
        "quiet_hours_start": "22:00:00",
        "quiet_hours_end": "07:00:00",
        "allow_severe_overrides": True,
        "min_severity_level": "poor",
        "updated_at": "2026-11-28T05:00:00+00:00",
    }
    mock_api.post(f"{REST}/notification_preferences").respond(201, json=[default_row])

    resp = await client.get(
        f"/api/v1/notifications/preferences?household_id={HID}", headers=headers
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["household_id"] == HID
    assert data["quiet_hours_start"] == "22:00:00"
    assert data["allow_severe_overrides"] is True


async def test_update_preferences_success(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    current_row = {
        "household_id": HID,
        "email_enabled": True,
        "in_app_enabled": True,
        "morning_briefing_time": "07:30:00",
        "evening_briefing_time": "19:30:00",
        "quiet_hours_start": "22:00:00",
        "quiet_hours_end": "07:00:00",
        "allow_severe_overrides": True,
        "min_severity_level": "poor",
        "updated_at": "2026-11-28T05:00:00+00:00",
    }
    mock_api.get(f"{REST}/notification_preferences").respond(200, json=[current_row])

    updated_row = dict(current_row)
    updated_row["quiet_hours_start"] = "23:00:00"
    updated_row["min_severity_level"] = "very_poor"
    mock_api.patch(f"{REST}/notification_preferences").respond(200, json=[updated_row])

    payload = {
        "quiet_hours_start": "23:00:00",
        "min_severity_level": "very_poor",
    }
    resp = await client.patch(
        f"/api/v1/notifications/preferences?household_id={HID}", json=payload, headers=headers
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["quiet_hours_start"] == "23:00:00"
    assert data["min_severity_level"] == "very_poor"


async def test_list_inbox_and_mark_read(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    event_row = {
        "id": EID,
        "household_id": HID,
        "user_id": USER,
        "channel": "in_app",
        "event_type": "severe_spike",
        "title": "Severe Air Quality Spike",
        "body": "Localized PM2.5 exceeded 280 ug/m3. Please activate indoor HEPA filtration.",
        "severity": "critical",
        "read": False,
        "created_at": "2026-11-28T06:00:00+00:00",
    }
    mock_api.get(f"{REST}/notification_events").respond(200, json=[event_row])

    resp = await client.get(f"/api/v1/notifications/inbox?household_id={HID}", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["id"] == EID
    assert data[0]["read"] is False

    # Mark as read
    marked_row = dict(event_row)
    marked_row["read"] = True
    mock_api.patch(f"{REST}/notification_events").respond(200, json=[marked_row])

    patch_resp = await client.patch(f"/api/v1/notifications/inbox/{EID}/read", headers=headers)
    assert patch_resp.status_code == 200
    assert patch_resp.json()["read"] is True


async def test_get_or_generate_weekly_report(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Existing report check -> none
    mock_api.get(f"{REST}/weekly_household_reports").respond(200, json=[])

    # 2. Historical plans query
    mock_api.get(f"{REST}/daily_plans").respond(
        200,
        json=[
            {"id": str(uuid.uuid4()), "plan_date": "2026-11-21", "status": "active"},
            {"id": str(uuid.uuid4()), "plan_date": "2026-11-22", "status": "active"},
        ],
    )

    # 2b. Activity events query for genuine inversion avoidance calculation
    mock_api.get(url__startswith=f"{REST}/activity_events").respond(
        200,
        json=[
            {"id": str(uuid.uuid4()), "status": "completed", "duration_minutes": 90},
            {"id": str(uuid.uuid4()), "status": "rescheduled", "duration_minutes": 90},
        ],
    )

    # 3. Community participation query
    mock_api.get(url__startswith=f"{REST}/initiative_participation").respond(
        200, json=[{"id": str(uuid.uuid4()), "status": "pledged"}]
    )

    # 3b. Impact estimates query for genuine CO2 avoided calculation
    mock_api.get(url__startswith=f"{REST}/impact_estimates").respond(
        200, json=[{"kg_co2e_saved": 2.8}]
    )

    # 4. Insert report
    report_row = {
        "id": str(uuid.uuid4()),
        "household_id": HID,
        "week_start_date": "2026-11-21",
        "week_end_date": "2026-11-27",
        "summary_metrics": {
            "daily_plans_optimized": 2,
            "community_initiatives_supported": 1,
            "monitored_days": 7,
            "reported_inversion_avoidance_hours": 3.0,
            "estimated_co2_kg_avoided": 2.8,
        },
        "highlights": [
            "Optimized 2 daily routine schedules to avoid peak morning ground inversions."
        ],
        "created_at": "2026-11-28T07:00:00+00:00",
    }
    mock_api.post(f"{REST}/weekly_household_reports").respond(201, json=[report_row])

    resp = await client.get(
        f"/api/v1/notifications/reports/weekly?household_id={HID}&week_start=2026-11-21",
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["household_id"] == HID
    assert data["week_start_date"] == "2026-11-21"
    assert data["summary_metrics"]["daily_plans_optimized"] == 2
