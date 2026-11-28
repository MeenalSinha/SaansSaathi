from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx
from app.domain.assistant.contracts import SafetyCategory

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "8a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
HID = "8a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"


async def test_assistant_unauthorized(client: httpx.AsyncClient) -> None:
    resp = await client.post("/api/v1/assistant/messages", json={"prompt": "What is AQI?"})
    assert resp.status_code == 401


async def test_assistant_medical_boundary_guardrail(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}
    now_iso = "2026-11-28T06:00:00+00:00"
    conv_id = str(uuid.uuid4())
    msg_id = str(uuid.uuid4())

    hh_row = {"id": HID, "display_name": "Sinha Residence"}
    mock_api.get(url__startswith=f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[hh_row])
    )

    conv_record = {
        "id": conv_id,
        "household_id": HID,
        "title": "Medical Query",
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    mock_api.post(f"{REST}/conversations").mock(
        return_value=httpx.Response(201, json=[conv_record])
    )

    msg_record = {
        "id": msg_id,
        "conversation_id": conv_id,
        "role": "user",
        "content": "I have severe asthma wheezing, what steroid medicine to take?",
        "created_at": now_iso,
    }
    mock_api.post(f"{REST}/messages").mock(return_value=httpx.Response(201, json=[msg_record]))

    resp = await client.post(
        "/api/v1/assistant/messages",
        headers=headers,
        json={
            "prompt": "I have severe asthma wheezing, what steroid medicine to take?",
            "household_id": HID,
        },
    )

    assert resp.status_code == 200
    data = resp.json()
    assert data["conversation"]["id"] == conv_id
    payload = data["structured_payload"]
    assert payload["safety_category"] == SafetyCategory.medical_boundary
    assert "medical diagnosis" in payload["answer"].lower()
    assert "medical_disclaimer" in payload


async def test_assistant_routine_advisory(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}
    now_iso = "2026-11-28T06:00:00+00:00"
    conv_id = str(uuid.uuid4())
    msg_id = str(uuid.uuid4())

    hh_row = {
        "id": HID,
        "display_name": "Sinha Residence",
        "timezone": "Asia/Kolkata",
        "created_at": "2026-11-25T08:00:00+00:00",
        "updated_at": "2026-11-25T08:00:00+00:00",
        "household_memberships": [{"user_id": USER, "role": "owner"}],
        "household_preferences": {
            "member_groups": {"adults": 2, "children": 0, "older_adults": 1},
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
                "household_id": HID,
                "label": "Home",
                "locality": "Connaught Place",
                "city": "Delhi",
                "region": "Delhi",
                "country_code": "IN",
                "latitude_rounded": 28.63,
                "longitude_rounded": 77.22,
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

    conv_record = {
        "id": conv_id,
        "household_id": HID,
        "title": "Morning Walk Routine",
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    mock_api.post(f"{REST}/conversations").mock(
        return_value=httpx.Response(201, json=[conv_record])
    )

    msg_record = {
        "id": msg_id,
        "conversation_id": conv_id,
        "role": "user",
        "content": "Can I go for an early morning walk tomorrow at 6 AM?",
        "created_at": now_iso,
    }
    mock_api.post(f"{REST}/messages").mock(return_value=httpx.Response(201, json=[msg_record]))
    mock_api.get(url__startswith=f"{REST}/daily_plans").mock(
        return_value=httpx.Response(200, json=[])
    )
    mock_api.post(f"{REST}/daily_plans").mock(
        return_value=httpx.Response(
            201,
            json=[
                {
                    "id": str(uuid.uuid4()),
                    "household_id": HID,
                    "plan_date": "2026-11-28",
                    "status": "active",
                    "summary": "Avoid morning inversion",
                    "input_context_hash": "hash123",
                    "created_at": now_iso,
                    "updated_at": now_iso,
                }
            ],
        )
    )

    resp = await client.post(
        "/api/v1/assistant/messages",
        headers=headers,
        json={
            "prompt": "Can I go for an early morning walk tomorrow at 6 AM?",
            "household_id": HID,
        },
    )

    assert resp.status_code == 200
    data = resp.json()
    payload = data["structured_payload"]
    assert payload["safety_category"] == SafetyCategory.general_environmental_guidance
    assert "get_environment_summary" in payload["tool_calls_executed"]
    assert len(payload["source_refs"]) > 0
