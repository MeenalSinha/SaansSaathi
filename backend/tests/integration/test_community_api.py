from __future__ import annotations

import uuid
from collections.abc import Callable

import httpx
import respx

from tests.conftest import SUPABASE_URL

REST = f"{SUPABASE_URL}/rest/v1"
USER = "6a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
MODERATOR = "6a1c7a0e-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
GROUP_ID = "6a1c7a0e-cccc-4ccc-8ccc-cccccccccccc"
REPORT_ID = "6a1c7a0e-dddd-4ddd-8ddd-dddddddddddd"
INITIATIVE_ID = "6a1c7a0e-eeee-4eee-8eee-eeeeeeeeeeee"


async def test_community_endpoints_require_auth(client: httpx.AsyncClient) -> None:
    resp1 = await client.get("/api/v1/community/groups")
    assert resp1.status_code == 401

    resp2 = await client.post("/api/v1/community/reports", json={})
    assert resp2.status_code == 401

    resp3 = await client.post("/api/v1/community/initiatives", json={})
    assert resp3.status_code == 401


async def test_list_groups_success(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    group_rows = [
        {
            "id": GROUP_ID,
            "name": "Delhi NCR Clean Air Collective",
            "slug": "delhi-ncr-collective",
            "description": "Regional clean air coalition.",
            "city": "Delhi NCR",
            "locality": "National Capital Region",
            "created_by": None,
            "created_at": "2026-11-28T05:00:00+00:00",
            "updated_at": "2026-11-28T05:00:00+00:00",
            "community_memberships": [{"count": 128}],
        }
    ]
    mock_api.get(f"{REST}/community_groups").respond(200, json=group_rows)

    resp = await client.get("/api/v1/community/groups", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["slug"] == "delhi-ncr-collective"
    assert data[0]["member_count"] == 128


async def test_create_report_rejects_precise_address_for_privacy(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "group_id": GROUP_ID,
        "category": "waste_burning",
        "coarse_locality": "Flat no 402, Tower 5, Anand Vihar",
        "description": "Continuous garbage burning next to boundary wall.",
        "severity": "high",
    }
    resp = await client.post("/api/v1/community/reports", json=payload, headers=headers)
    assert resp.status_code == 422
    assert "Precise street or house numbers are prohibited" in resp.json()["error"]["message"]


async def test_create_report_success_defaults_to_pending(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # Mock user recent reports check (for rate limit)
    mock_api.get(f"{REST}/community_reports").respond(200, json=[])

    created_row = {
        "id": REPORT_ID,
        "group_id": GROUP_ID,
        "user_id": USER,
        "household_id": None,
        "category": "waste_burning",
        "coarse_locality": "Near Anand Vihar Bus Terminal Flyover",
        "description": "Continuous biomass / waste burning on roadside embankment.",
        "status": "pending_review",
        "severity": "high",
        "created_at": "2026-11-28T06:00:00+00:00",
        "updated_at": "2026-11-28T06:00:00+00:00",
    }
    mock_api.post(f"{REST}/community_reports").respond(201, json=[created_row])

    payload = {
        "group_id": GROUP_ID,
        "category": "waste_burning",
        "coarse_locality": "Near Anand Vihar Bus Terminal Flyover",
        "description": "Continuous biomass / waste burning on roadside embankment.",
        "severity": "high",
    }
    resp = await client.post("/api/v1/community/reports", json=payload, headers=headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["status"] == "pending_review"
    assert data["category"] == "waste_burning"


async def test_moderate_report_requires_moderator_privileges(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # Mock report lookup
    report_row = {
        "id": REPORT_ID,
        "group_id": GROUP_ID,
        "user_id": "another-user",
        "status": "pending_review",
    }
    mock_api.get(f"{REST}/community_reports").respond(200, json=[report_row])

    # Mock membership lookup returning normal 'member' role
    membership_row = {
        "id": str(uuid.uuid4()),
        "group_id": GROUP_ID,
        "user_id": USER,
        "role": "member",
        "joined_at": "2026-11-28T00:00:00+00:00",
    }
    mock_api.get(f"{REST}/community_memberships").respond(200, json=[membership_row])

    payload = {"action": "approve", "reason": "Verified"}
    resp = await client.post(
        f"/api/v1/community/reports/{REPORT_ID}/moderate", json=payload, headers=headers
    )
    assert resp.status_code == 403


async def test_moderate_report_success_for_moderator(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(MODERATOR)
    headers = {"Authorization": f"Bearer {token}"}

    # Mock report lookup
    report_row = {
        "id": REPORT_ID,
        "group_id": GROUP_ID,
        "user_id": USER,
        "household_id": None,
        "category": "waste_burning",
        "coarse_locality": "Near Anand Vihar Bus Terminal Flyover",
        "description": "Continuous biomass / waste burning on roadside embankment.",
        "status": "pending_review",
        "severity": "high",
        "created_at": "2026-11-28T06:00:00+00:00",
        "updated_at": "2026-11-28T06:00:00+00:00",
    }
    mock_api.get(f"{REST}/community_reports").respond(200, json=[report_row])

    # Mock membership lookup returning 'moderator'
    membership_row = {
        "id": str(uuid.uuid4()),
        "group_id": GROUP_ID,
        "user_id": MODERATOR,
        "role": "moderator",
        "joined_at": "2026-11-28T00:00:00+00:00",
    }
    mock_api.get(f"{REST}/community_memberships").respond(200, json=[membership_row])

    # Mock patch report
    updated_row = dict(report_row)
    updated_row["status"] = "approved"
    mock_api.patch(f"{REST}/community_reports").respond(200, json=[updated_row])

    # Mock moderation event log
    mock_api.post(f"{REST}/report_moderation_events").respond(201, json=[{}])

    payload = {"action": "approve", "reason": "Ground plume confirmed via observation."}
    resp = await client.post(
        f"/api/v1/community/reports/{REPORT_ID}/moderate", json=payload, headers=headers
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "approved"


async def test_pledge_initiative_success(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # Mock initiative lookup and membership verification
    mock_api.get(url__startswith=f"{REST}/community_initiatives").respond(
        200, json=[{"id": INITIATIVE_ID, "group_id": GROUP_ID}]
    )
    membership_row = {
        "id": str(uuid.uuid4()),
        "group_id": GROUP_ID,
        "user_id": USER,
        "household_id": None,
        "role": "member",
        "joined_at": "2026-11-28T06:00:00+00:00",
    }
    mock_api.get(url__startswith=f"{REST}/community_memberships").respond(
        200, json=[membership_row]
    )

    participation_row = {
        "id": str(uuid.uuid4()),
        "initiative_id": INITIATIVE_ID,
        "user_id": USER,
        "household_id": None,
        "status": "pledged",
        "created_at": "2026-11-28T07:00:00+00:00",
    }
    mock_api.post(f"{REST}/initiative_participation").respond(201, json=[participation_row])

    payload = {"initiative_id": INITIATIVE_ID}
    resp = await client.post("/api/v1/community/initiatives/pledge", json=payload, headers=headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["status"] == "pledged"
    assert data["initiative_id"] == INITIATIVE_ID


async def test_create_report_rate_limiting_enforced(
    client: httpx.AsyncClient, make_token: Callable[..., str], mock_api: respx.MockRouter
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # Simulate 3 existing reports in the last 15 minutes
    mock_api.get(url__startswith=f"{REST}/community_reports").respond(
        200, json=[{"id": str(uuid.uuid4())}, {"id": str(uuid.uuid4())}, {"id": str(uuid.uuid4())}]
    )

    payload = {
        "group_id": GROUP_ID,
        "category": "waste_burning",
        "coarse_locality": "Near Community Center, Mayur Vihar",
        "description": "Visible smoke near park boundary.",
        "severity": "medium",
    }
    resp = await client.post("/api/v1/community/reports", json=payload, headers=headers)
    assert resp.status_code == 422
    assert "Submission limit reached" in resp.json()["error"]["message"]


async def test_create_report_rejects_contact_details_for_privacy(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}

    # Payload with phone number
    payload = {
        "group_id": GROUP_ID,
        "category": "waste_burning",
        "coarse_locality": "Anand Vihar ISBT",
        "description": "Call me at 9876543210 for details.",
        "severity": "high",
    }
    resp = await client.post("/api/v1/community/reports", json=payload, headers=headers)
    assert resp.status_code == 422
    assert "Personal contact details" in resp.json()["error"]["message"]
