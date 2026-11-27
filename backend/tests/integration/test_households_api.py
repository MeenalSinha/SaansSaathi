import json
import uuid
from collections.abc import Callable
from typing import Any

import httpx
import pytest
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "6f1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
OTHER = "6f1c7a0e-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
HID = "6f1c7a0e-cccc-4ccc-8ccc-cccccccccccc"


def body(**kw: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "client_request_id": str(uuid.uuid4()),
        "display_name": "  Home  ",
        "member_groups": {"adults": 2, "children": 1, "older_adults": 0},
        "activity_preferences": {"morning_exercise": True, "other": ["outdoor_play"]},
        "monthly_budget_inr": 5000,
        "preferred_language": "en",
        "commute": {
            "mode": "car",
            "distance_km_one_way": 12.5,
            "trips_per_week": 10,
            "vehicle_type": "hatchback",
            "fuel_type": "petrol",
            "occupancy_persons": 2,
        },
        "location": {
            "label": "Sector 62",
            "locality": "Sector 62",
            "city": "Noida",
            "region": "Uttar Pradesh",
            "country_code": "IN",
            "latitude": 28.627123,
            "longitude": 77.365987,
            "confirmed": True,
        },
    }
    return {**base, **kw}


def row(role: str = "owner", user: str = USER, **kw: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "id": HID,
        "display_name": "Home",
        "timezone": "Asia/Kolkata",
        "created_at": "2026-11-25T08:00:00+00:00",
        "updated_at": "2026-11-25T08:00:00+00:00",
        "household_memberships": [{"user_id": user, "role": role}],
        "household_preferences": {
            "member_groups": {"adults": 2, "children": 1, "older_adults": 0},
            "activity_preferences": {"morning_exercise": True, "other": []},
            "monthly_budget_inr": 5000,
            "preferred_language": "en",
            "unit_preferences": {"distance": "km", "temperature": "celsius"},
        },
        "saved_locations": [
            {
                "id": str(uuid.uuid4()),
                "label": "Sector 62",
                "locality": "Sector 62",
                "city": "Noida",
                "region": "Uttar Pradesh",
                "country_code": "IN",
                "latitude_rounded": 28.63,
                "longitude_rounded": 77.37,
                "precision_level": "locality",
                "is_primary": True,
                "updated_at": "2026-11-25T08:00:00+00:00",
            }
        ],
        "commute_profiles": None,
    }
    return {**base, **kw}


@pytest.fixture
def me(make_token: Callable[..., str]) -> tuple[dict[str, str], str]:
    token = make_token(USER)
    return {"Authorization": f"Bearer {token}"}, token


async def test_create_is_atomic_rpc_with_user_token_and_rounded_location(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    headers, token = me
    rpc = mock_api.post(f"{REST}/rpc/create_household_profile").mock(
        return_value=httpx.Response(200, json=HID)
    )
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    payload = body()
    r = await client.post("/api/v1/households", json=payload, headers=headers)
    assert r.status_code == 201, r.text
    sent = rpc.calls.last.request
    assert sent.headers["authorization"] == f"Bearer {token}"
    assert sent.headers["apikey"] == "anon-test-key"
    content = json.loads(sent.content)
    assert content["p_client_request_id"] == payload["client_request_id"]
    profile = content["p_profile"]
    assert profile["display_name"] == "Home" and profile["timezone"] == "Asia/Kolkata"
    assert profile["location"]["latitude_rounded"] == 28.63
    assert profile["location"]["longitude_rounded"] == 77.37
    assert "latitude" not in profile["location"] and "confirmed" not in profile["location"]
    out = r.json()["data"]
    assert out["role"] == "owner" and out["completion"]["percent"] == 80


@pytest.mark.parametrize(
    "mutation",
    [
        {"member_groups": {"adults": 0}},
        {"member_groups": {"adults": 15, "children": 10}},
        {"monthly_budget_inr": -1},
        {"monthly_budget_inr": 99_999_999},
        {"preferred_language": "fr"},
        {"commute": {"mode": "car", "distance_km_one_way": 9999, "trips_per_week": 5}},
        {
            "commute": {
                "mode": "metro_rail",
                "distance_km_one_way": 5,
                "trips_per_week": 5,
                "fuel_type": "diesel",
            }
        },
        {"location": {"label": "x", "city": "y", "country_code": "IN", "confirmed": False}},
        {"created_by_user_id": OTHER},
        {"member_groups": {"adults": 1, "child_names": ["A"]}},
    ],
)
async def test_invalid_create_never_reaches_database(
    client: httpx.AsyncClient,
    mock_api: respx.MockRouter,
    me: tuple[dict[str, str], str],
    mutation: dict[str, Any],
) -> None:
    rpc = mock_api.post(f"{REST}/rpc/create_household_profile").mock(
        return_value=httpx.Response(200, json=HID)
    )
    r = await client.post("/api/v1/households", json=body(**mutation), headers=me[0])
    assert r.status_code == 422 and not rpc.called
    assert r.json()["error"]["code"] == "validation_error"


async def test_get_hides_households_the_caller_is_not_a_member_of(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[]))
    assert (await client.get(f"/api/v1/households/{HID}", headers=me[0])).status_code == 404
    # Even if the data layer wrongly returned another user's row, the service refuses it.
    mock_api.get(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[row(user=OTHER)])
    )
    assert (await client.get(f"/api/v1/households/{HID}", headers=me[0])).status_code == 404


async def test_bad_uuid_path(client: httpx.AsyncClient, me: tuple[dict[str, str], str]) -> None:
    assert (await client.get("/api/v1/households/not-a-uuid", headers=me[0])).status_code == 422


async def test_update_uses_rpc_and_returns_fresh_profile(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[row("adult_member")])
    )
    rpc = mock_api.post(f"{REST}/rpc/update_household_profile").mock(
        return_value=httpx.Response(204)
    )
    payload = body()
    payload.pop("client_request_id")
    r = await client.put(f"/api/v1/households/{HID}", json=payload, headers=me[0])
    assert r.status_code == 200
    assert json.loads(rpc.calls.last.request.content)["p_household_id"] == HID


async def test_update_can_remove_location(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    rpc = mock_api.post(f"{REST}/rpc/update_household_profile").mock(
        return_value=httpx.Response(204)
    )
    payload = body(location=None, commute=None)
    payload.pop("client_request_id")
    r = await client.put(f"/api/v1/households/{HID}", json=payload, headers=me[0])
    assert r.status_code == 200
    sent = json.loads(rpc.calls.last.request.content)["p_profile"]
    assert sent["location"] is None and sent["commute"] is None


async def test_update_forbidden_when_database_denies(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    mock_api.post(f"{REST}/rpc/update_household_profile").mock(
        return_value=httpx.Response(403, json={"code": "PT403", "message": "internal detail"})
    )
    payload = body()
    payload.pop("client_request_id")
    r = await client.put(f"/api/v1/households/{HID}", json=payload, headers=me[0])
    assert r.status_code == 403 and "internal detail" not in r.text


async def test_delete_requires_owner_even_before_database(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[row("adult_member")])
    )
    delete = mock_api.delete(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[{"id": HID}])
    )
    r = await client.delete(f"/api/v1/households/{HID}", headers=me[0])
    assert r.status_code == 403 and not delete.called


async def test_delete_owner_ok_and_rls_empty_result_is_forbidden(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    delete = mock_api.delete(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[{"id": HID}])
    )
    assert (await client.delete(f"/api/v1/households/{HID}", headers=me[0])).status_code == 204
    assert delete.calls.last.request.url.params["id"] == f"eq.{HID}"
    delete.mock(return_value=httpx.Response(200, json=[]))
    assert (await client.delete(f"/api/v1/households/{HID}", headers=me[0])).status_code == 403


async def test_list_only_includes_own_memberships(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mine = {**row(), "saved_locations": [{"label": "Sector 62", "is_primary": True}]}
    theirs = row(user=OTHER) | {"id": str(uuid.uuid4())}
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[mine, theirs]))
    r = await client.get("/api/v1/households", headers=me[0])
    data = r.json()["data"]
    assert [h["id"] for h in data] == [HID] and data[0]["locality_label"] == "Sector 62"


@pytest.mark.parametrize(
    ("upstream", "expected", "code"),
    [
        (httpx.Response(401, json={"code": "PGRST301"}), 401, "unauthenticated"),
        (
            httpx.Response(500, json={"message": "db password is hunter2"}),
            503,
            "service_unavailable",
        ),
        (httpx.Response(409, json={"code": "23505"}), 409, "conflict"),
    ],
)
async def test_database_errors_map_safely(
    client: httpx.AsyncClient,
    mock_api: respx.MockRouter,
    me: tuple[dict[str, str], str],
    upstream: httpx.Response,
    expected: int,
    code: str,
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=upstream)
    r = await client.get("/api/v1/households", headers=me[0])
    assert r.status_code == expected and r.json()["error"]["code"] == code
    assert "hunter2" not in r.text


async def test_database_unreachable_fails_closed(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, me: tuple[dict[str, str], str]
) -> None:
    mock_api.get(f"{REST}/households").mock(side_effect=httpx.ConnectError("boom"))
    r = await client.get("/api/v1/households", headers=me[0])
    assert r.status_code == 503
    mock_api.post(f"{REST}/rpc/create_household_profile").mock(
        side_effect=httpx.ReadTimeout("slow")
    )
    r2 = await client.post("/api/v1/households", json=body(), headers=me[0])
    assert r2.status_code == 503 and "created" not in r2.text.lower()
