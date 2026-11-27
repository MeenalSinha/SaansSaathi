"""Security-focused tests: identity comes only from the verified token, the service-role key is
never used for ordinary requests, and account deletion cannot remove other owners' data."""

import json
import uuid
from collections.abc import Callable
from typing import Any

import httpx
import pytest
import respx
from app.core.config import Settings
from app.main import create_app

from tests.conftest import JWKS_URL, SUPABASE_URL, TEST_ORIGIN
from tests.integration.test_households_api import HID, OTHER, REST, USER, body, row

SERVICE_KEY = "service-role-key-must-never-leak"


@pytest.fixture
async def admin_client(jwks_document: dict[str, Any], mock_api: respx.MockRouter) -> Any:
    s = Settings(
        _env_file=None,
        app_env="test",
        cors_allowed_origins=[TEST_ORIGIN],
        supabase_url=SUPABASE_URL,
        supabase_anon_key="anon-test-key",
        supabase_jwt_jwks_url=JWKS_URL,
        supabase_service_role_key=SERVICE_KEY,
    )
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(200, json=jwks_document))
    app = create_app(s)
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://t"
        ) as c:
            yield c


async def test_service_role_key_is_never_sent_on_user_requests(
    admin_client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    headers = {"Authorization": f"Bearer {make_token(USER)}"}
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    mock_api.post(f"{REST}/rpc/create_household_profile").mock(
        return_value=httpx.Response(200, json=HID)
    )
    await admin_client.get("/api/v1/households", headers=headers)
    await admin_client.post("/api/v1/households", json=body(), headers=headers)
    for call in mock_api.calls:
        if str(call.request.url).startswith(REST):
            assert SERVICE_KEY not in json.dumps(dict(call.request.headers))


async def test_body_cannot_override_identity(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    headers = {"Authorization": f"Bearer {make_token(USER)}"}
    rpc = mock_api.post(f"{REST}/rpc/create_household_profile").mock(
        return_value=httpx.Response(200, json=HID)
    )
    for field in ("user_id", "created_by_user_id", "owner_id", "role"):
        r = await client.post("/api/v1/households", json=body(**{field: OTHER}), headers=headers)
        assert r.status_code == 422
    assert not rpc.called


async def test_each_request_forwards_its_own_callers_token(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    route = mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[]))
    t1, t2 = make_token(USER), make_token(OTHER)
    await client.get("/api/v1/households", headers={"Authorization": f"Bearer {t1}"})
    await client.get("/api/v1/households", headers={"Authorization": f"Bearer {t2}"})
    sent = [c.request.headers["authorization"] for c in route.calls]
    assert sent == [f"Bearer {t1}", f"Bearer {t2}"]


async def test_cross_household_access_is_denied_for_read_update_delete(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    """Simulates RLS returning no rows for a non-member."""
    headers = {"Authorization": f"Bearer {make_token(OTHER)}"}
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[]))
    update = mock_api.post(f"{REST}/rpc/update_household_profile").mock(
        return_value=httpx.Response(204)
    )
    delete = mock_api.delete(f"{REST}/households").mock(return_value=httpx.Response(200, json=[]))
    payload = body()
    payload.pop("client_request_id")
    assert (await client.get(f"/api/v1/households/{HID}", headers=headers)).status_code == 404
    assert (
        await client.put(f"/api/v1/households/{HID}", json=payload, headers=headers)
    ).status_code == 404
    assert (await client.delete(f"/api/v1/households/{HID}", headers=headers)).status_code == 404
    assert not update.called and not delete.called


async def test_account_deletion_refuses_when_owned_household_has_other_members(
    admin_client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    shared = row() | {
        "household_memberships": [
            {"user_id": USER, "role": "owner"},
            {"user_id": OTHER, "role": "adult_member"},
        ]
    }
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[shared]))
    mock_api.get(f"{REST}/household_memberships").mock(
        return_value=httpx.Response(
            200,
            json=[{"household_id": HID, "user_id": USER}, {"household_id": HID, "user_id": OTHER}],
        )
    )
    admin = mock_api.delete(f"{SUPABASE_URL}/auth/v1/admin/users/{USER}").mock(
        return_value=httpx.Response(200)
    )
    delete_rows = mock_api.delete(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[])
    )
    r = await admin_client.post(
        "/api/v1/account/delete",
        json={"confirm": True},
        headers={"Authorization": f"Bearer {make_token(USER)}"},
    )
    assert r.status_code == 409 and not admin.called and not delete_rows.called


async def test_account_deletion_removes_sole_owned_households_then_user(
    admin_client: httpx.AsyncClient, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    mock_api.get(f"{REST}/households").mock(return_value=httpx.Response(200, json=[row()]))
    mock_api.get(f"{REST}/household_memberships").mock(
        return_value=httpx.Response(200, json=[{"household_id": HID, "user_id": USER}])
    )
    delete_rows = mock_api.delete(f"{REST}/households").mock(
        return_value=httpx.Response(200, json=[{"id": HID}])
    )
    admin = mock_api.delete(f"{SUPABASE_URL}/auth/v1/admin/users/{USER}").mock(
        return_value=httpx.Response(200, json={})
    )
    r = await admin_client.post(
        "/api/v1/account/delete",
        json={"confirm": True},
        headers={"Authorization": f"Bearer {make_token(USER)}"},
    )
    assert r.status_code == 204 and delete_rows.called and admin.called
    assert admin.calls.last.request.headers["authorization"] == f"Bearer {SERVICE_KEY}"
    assert str(uuid.UUID(USER)) in str(admin.calls.last.request.url)


async def test_account_deletion_requires_authentication(admin_client: httpx.AsyncClient) -> None:
    r = await admin_client.post("/api/v1/account/delete", json={"confirm": True})
    assert r.status_code == 401


async def test_errors_do_not_expose_secrets(
    admin_client: httpx.AsyncClient, mock_api: respx.MockRouter
) -> None:
    mock_api.post(f"{REST}/rpc/readiness_probe").mock(return_value=httpx.Response(500))
    for path in ("/api/v1/me", "/api/v1/nope", "/api/v1/health/ready"):
        r = await admin_client.get(path)
        assert SERVICE_KEY not in r.text and "anon-test-key" not in r.text
