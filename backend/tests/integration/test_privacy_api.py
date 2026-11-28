from datetime import datetime
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from app.api.deps import get_current_user, get_privacy_service
from app.core.security import AuthenticatedUser
from app.domain.privacy.contracts import (
    ConsentRecordDomain,
    ConsentType,
    PrivacyRequestDomain,
    PrivacyRequestStatus,
    PrivacyRequestType,
    UserDataExportDomain,
)
from app.main import create_app
from httpx import ASGITransport, AsyncClient

test_user = AuthenticatedUser(
    id=uuid4(),
    email="privacy_tester@example.test",
    access_token="valid-token",
)


@pytest.fixture
def mock_privacy_service() -> AsyncMock:
    svc = AsyncMock()
    now = datetime.now()
    svc.list_consents = AsyncMock(
        return_value=[
            ConsentRecordDomain(
                id=uuid4(),
                user_id=test_user.id,
                consent_type=ConsentType.TERMS_OF_SERVICE,
                granted=True,
                created_at=now,
            )
        ]
    )
    svc.record_consent = AsyncMock(
        return_value=ConsentRecordDomain(
            id=uuid4(),
            user_id=test_user.id,
            consent_type=ConsentType.PRIVACY_POLICY,
            granted=True,
            created_at=now,
        )
    )
    svc.export_user_data = AsyncMock(
        return_value=UserDataExportDomain(
            user_id=test_user.id,
            exported_at=now,
            households=[{"id": str(uuid4()), "name": "Test Home"}],
            memberships=[],
            daily_plans=[],
            notification_preferences=[],
            consents=[],
        )
    )
    svc.request_erasure = AsyncMock(
        return_value=PrivacyRequestDomain(
            id=uuid4(),
            user_id=test_user.id,
            request_type=PrivacyRequestType.ERASURE,
            status=PrivacyRequestStatus.PENDING,
            data_payload={"reason": "User requested purge"},
            created_at=now,
            completed_at=None,
        )
    )
    return svc


@pytest.mark.asyncio
async def test_list_consents_endpoint(mock_privacy_service: AsyncMock):
    app = create_app()
    app.dependency_overrides[get_current_user] = lambda: test_user
    app.dependency_overrides[get_privacy_service] = lambda: mock_privacy_service

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test/api/v1"
    ) as client:
        resp = await client.get("/privacy/consents")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["consent_type"] == "terms_of_service"


@pytest.mark.asyncio
async def test_record_consent_endpoint(mock_privacy_service: AsyncMock):
    app = create_app()
    app.dependency_overrides[get_current_user] = lambda: test_user
    app.dependency_overrides[get_privacy_service] = lambda: mock_privacy_service

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test/api/v1"
    ) as client:
        resp = await client.post(
            "/privacy/consents",
            json={"consent_type": "privacy_policy", "granted": True},
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["consent_type"] == "privacy_policy"


@pytest.mark.asyncio
async def test_export_user_data_endpoint(mock_privacy_service: AsyncMock):
    app = create_app()
    app.dependency_overrides[get_current_user] = lambda: test_user
    app.dependency_overrides[get_privacy_service] = lambda: mock_privacy_service

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test/api/v1"
    ) as client:
        resp = await client.post("/privacy/export")
        assert resp.status_code == 200
        data = resp.json()
        assert "households" in data
        assert len(data["households"]) == 1


@pytest.mark.asyncio
async def test_request_erasure_endpoint(mock_privacy_service: AsyncMock):
    app = create_app()
    app.dependency_overrides[get_current_user] = lambda: test_user
    app.dependency_overrides[get_privacy_service] = lambda: mock_privacy_service

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test/api/v1"
    ) as client:
        resp = await client.post("/privacy/erasure")
        assert resp.status_code == 202
        data = resp.json()
        assert data["request_type"] == "erasure"
        assert data["status"] == "pending"
