"""Privacy, Consent & Data Portability API Endpoints (Phase 15)."""

from __future__ import annotations

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, PrivacyServiceDep
from app.domain.privacy.contracts import (
    ConsentRecordDomain,
    PrivacyRequestDomain,
    RecordConsentRequest,
    UserDataExportDomain,
)

router = APIRouter(prefix="/privacy", tags=["privacy"])


@router.get("/consents", response_model=list[ConsentRecordDomain])
async def list_consents(
    user: CurrentUser,
    service: PrivacyServiceDep,
) -> list[ConsentRecordDomain]:
    return await service.list_consents(user, user.access_token)


@router.post("/consents", response_model=ConsentRecordDomain, status_code=status.HTTP_201_CREATED)
async def record_consent(
    request: RecordConsentRequest,
    user: CurrentUser,
    service: PrivacyServiceDep,
) -> ConsentRecordDomain:
    return await service.record_consent(user, user.access_token, request)


@router.post("/export", response_model=UserDataExportDomain)
async def export_user_data(
    user: CurrentUser,
    service: PrivacyServiceDep,
) -> UserDataExportDomain:
    return await service.export_user_data(user, user.access_token)


@router.post("/erasure", response_model=PrivacyRequestDomain, status_code=status.HTTP_202_ACCEPTED)
async def request_data_erasure(
    user: CurrentUser,
    service: PrivacyServiceDep,
) -> PrivacyRequestDomain:
    return await service.request_erasure(user, user.access_token)
