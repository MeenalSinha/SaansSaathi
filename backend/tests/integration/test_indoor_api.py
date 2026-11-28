from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "8a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
HID = "8a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"


async def test_estimate_cadr_public_endpoint(client: httpx.AsyncClient) -> None:
    payload = {
        "length_m": 4.5,
        "width_m": 3.5,
        "height_m": 2.8,
        "target_ach": 5.0,
        "purifier_cadr_cmh": 250.0,
    }
    resp = await client.post("/api/v1/indoor/estimate", json=payload)
    assert resp.status_code == 200
    data = resp.json()

    # 4.5 * 3.5 * 2.8 = 44.1 m³
    assert data["volume_m3"] == 44.1
    assert data["recommended_cadr_cmh"] == 220.5
    assert data["effective_ach"] == 5.67
    assert data["adequacy"] == "adequate"


async def test_get_guidance_public_endpoint(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/indoor/guidance")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 5
    titles = [g["title"] for g in data]
    assert any("Incense" in t for t in titles)


async def test_list_rooms_requires_auth(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/indoor/rooms")
    assert resp.status_code == 401


async def test_create_and_list_room_profiles_authenticated(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    room_id = str(uuid.uuid4())
    now_iso = "2026-11-28T06:00:00+00:00"

    hh_row = {"id": HID, "display_name": "Sinha Residence"}
    mock_api.get(url__startswith=f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[hh_row])
    )

    room_record = {
        "id": room_id,
        "household_id": HID,
        "name": "Master Bedroom",
        "room_type": "bedroom",
        "length_m": 4.2,
        "width_m": 3.8,
        "height_m": 3.0,
        "target_ach": 5.0,
        "purifier_cadr_cmh": 260.0,
        "notes": "East facing window with foam weatherstripping",
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    mock_api.post(f"{REST}/room_profiles").mock(
        return_value=httpx.Response(201, json=[room_record])
    )
    mock_api.get(url__startswith=f"{REST}/room_profiles").mock(
        return_value=httpx.Response(200, json=[room_record])
    )

    headers = {"Authorization": f"Bearer {token}"}
    create_payload = {
        "name": "Master Bedroom",
        "room_type": "bedroom",
        "length_m": 4.2,
        "width_m": 3.8,
        "height_m": 3.0,
        "target_ach": 5.0,
        "purifier_cadr_cmh": 260.0,
        "notes": "East facing window with foam weatherstripping",
    }

    # 1. Create Room
    create_resp = await client.post("/api/v1/indoor/rooms", json=create_payload, headers=headers)
    assert create_resp.status_code == 201
    created_data = create_resp.json()
    assert created_data["id"] == room_id
    assert created_data["volume_m3"] == 47.88
    assert created_data["adequacy"] == "adequate"

    # 2. List Rooms
    list_resp = await client.get("/api/v1/indoor/rooms", headers=headers)
    assert list_resp.status_code == 200
    rooms = list_resp.json()
    assert len(rooms) == 1
    assert rooms[0]["name"] == "Master Bedroom"


async def test_delete_room_profile(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    room_id = str(uuid.uuid4())

    mock_api.delete(url__startswith=f"{REST}/room_profiles").mock(
        return_value=httpx.Response(200, json=[{"id": room_id}])
    )

    headers = {"Authorization": f"Bearer {token}"}
    resp = await client.delete(f"/api/v1/indoor/rooms/{room_id}", headers=headers)
    assert resp.status_code == 204
