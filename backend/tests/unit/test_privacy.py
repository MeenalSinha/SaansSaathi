from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.domain.privacy.contracts import (
    ConsentType,
    PrivacyRequestStatus,
    PrivacyRequestType,
    RecordConsentRequest,
)
from app.services.privacy_service import PrivacyService


@pytest.fixture
def mock_db() -> AsyncMock:
    db = AsyncMock()
    db.request = AsyncMock(return_value=[])
    return db


@pytest.fixture
def settings() -> Settings:
    return Settings(
        supabase_url="https://test.supabase.co",
        supabase_anon_key="test-anon-key",
        default_timezone="Asia/Kolkata",
    )


@pytest.fixture
def test_user() -> AuthenticatedUser:
    return AuthenticatedUser(
        id=uuid4(),
        email="privacy_user@example.test",
        access_token="test-token",
    )


@pytest.mark.asyncio
async def test_record_consent(settings: Settings, mock_db: AsyncMock, test_user: AuthenticatedUser):
    service = PrivacyService(settings, mock_db)
    req = RecordConsentRequest(
        consent_type=ConsentType.TERMS_OF_SERVICE,
        granted=True,
        ip_coarse="203.0.113.0/24",
        user_agent="Mozilla/5.0",
    )

    consent = await service.record_consent(test_user, "test-token", req)

    assert consent.user_id == test_user.id
    assert consent.consent_type == ConsentType.TERMS_OF_SERVICE
    assert consent.granted is True
    assert consent.revoked_at is None
    assert mock_db.request.call_count == 2  # 1 for consent insert, 1 for audit event


@pytest.mark.asyncio
async def test_export_user_data(
    settings: Settings, mock_db: AsyncMock, test_user: AuthenticatedUser
):
    hh_id = str(uuid4())

    async def mock_request(method, table, token, **kwargs):
        if table == "household_memberships":
            return [{"household_id": hh_id, "user_id": str(test_user.id)}]
        if table == "households":
            return [{"id": hh_id, "name": "Delhi Household"}]
        if table == "daily_plans":
            return [{"id": str(uuid4()), "plan_date": "2026-11-28"}]
        if table == "notification_preferences":
            return [{"household_id": hh_id, "email_enabled": True}]
        if table == "consent_records":
            return [{"consent_type": "terms_of_service", "granted": True}]
        return [{"id": str(uuid4())}]

    mock_db.request = AsyncMock(side_effect=mock_request)

    service = PrivacyService(settings, mock_db)
    export = await service.export_user_data(test_user, "test-token")

    assert export.user_id == test_user.id
    assert len(export.households) == 1
    assert export.households[0]["name"] == "Delhi Household"
    assert len(export.consents) == 1
    assert len(export.daily_plans) == 1


@pytest.mark.asyncio
async def test_request_erasure(
    settings: Settings, mock_db: AsyncMock, test_user: AuthenticatedUser
):
    hh_id = str(uuid4())

    async def mock_request(method, table, token, **kwargs):
        if table == "household_memberships" and method == "GET":
            return [{"household_id": hh_id, "user_id": str(test_user.id)}]
        return [{"id": str(uuid4())}]

    mock_db.request = AsyncMock(side_effect=mock_request)

    service = PrivacyService(settings, mock_db)
    req = await service.request_erasure(test_user, "test-token")

    assert req.user_id == test_user.id
    assert req.request_type == PrivacyRequestType.ERASURE
    assert req.status == PrivacyRequestStatus.COMPLETED
    assert req.completed_at is not None
    assert req.data_payload["erasure_status"] == "completed"
