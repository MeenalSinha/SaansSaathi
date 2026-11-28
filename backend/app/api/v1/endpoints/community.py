from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import CommunityServiceDep, CurrentUser
from app.domain.community.contracts import (
    CommunityDashboardSummary,
    CommunityGroupDomain,
    CommunityInitiativeDomain,
    CommunityMembershipDomain,
    CommunityReportDomain,
    CreateInitiativeRequest,
    CreateReportRequest,
    InitiativeParticipationDomain,
    ModerateReportRequest,
    PledgeInitiativeRequest,
    ReportStatus,
)

router = APIRouter(prefix="/community", tags=["community"])


@router.get("/groups", response_model=list[CommunityGroupDomain])
async def list_groups(
    user: CurrentUser,
    service: CommunityServiceDep,
) -> list[CommunityGroupDomain]:
    """List all available neighbourhood air collectives in Delhi NCR."""
    return await service.list_groups(user, user.access_token)


@router.get("/groups/{group_id}", response_model=CommunityGroupDomain)
async def get_group(
    group_id: UUID,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> CommunityGroupDomain:
    """Retrieve details and member count for a specific community collective."""
    return await service.get_group(user, user.access_token, group_id)


@router.post(
    "/groups/{group_id}/join",
    response_model=CommunityMembershipDomain,
    status_code=status.HTTP_201_CREATED,
)
async def join_group(
    group_id: UUID,
    user: CurrentUser,
    service: CommunityServiceDep,
    household_id: UUID | None = Query(default=None),
) -> CommunityMembershipDomain:
    """Join a neighbourhood air collective as an active member."""
    return await service.join_group(user, user.access_token, group_id, household_id)


@router.get("/groups/{group_id}/dashboard", response_model=CommunityDashboardSummary)
async def get_dashboard(
    group_id: UUID,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> CommunityDashboardSummary:
    """Get community dashboard including members, approved reports, and initiatives."""
    return await service.get_dashboard_summary(user, user.access_token, group_id)


@router.post(
    "/reports",
    response_model=CommunityReportDomain,
    status_code=status.HTTP_201_CREATED,
)
async def create_report(
    payload: CreateReportRequest,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> CommunityReportDomain:
    """Submit a localized air pollution source report (smoke, waste burning, dust)."""
    return await service.create_report(user, user.access_token, payload)


@router.get("/groups/{group_id}/reports", response_model=list[CommunityReportDomain])
async def list_reports(
    group_id: UUID,
    user: CurrentUser,
    service: CommunityServiceDep,
    report_status: ReportStatus | None = Query(default=None, alias="status"),
) -> list[CommunityReportDomain]:
    """List pollution reports for a community group."""
    return await service.list_reports(user, user.access_token, group_id, report_status)


@router.post("/reports/{report_id}/moderate", response_model=CommunityReportDomain)
async def moderate_report(
    report_id: UUID,
    payload: ModerateReportRequest,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> CommunityReportDomain:
    """Moderate a community report (Approve, Reject, or Flag). Requires moderator or admin."""
    return await service.moderate_report(user, user.access_token, report_id, payload)


@router.get("/groups/{group_id}/initiatives", response_model=list[CommunityInitiativeDomain])
async def list_initiatives(
    group_id: UUID,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> list[CommunityInitiativeDomain]:
    """List collective clean air initiatives for a community collective."""
    return await service.list_initiatives(user, user.access_token, group_id)


@router.post(
    "/initiatives",
    response_model=CommunityInitiativeDomain,
    status_code=status.HTTP_201_CREATED,
)
async def create_initiative(
    payload: CreateInitiativeRequest,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> CommunityInitiativeDomain:
    """Launch a collective action initiative. Requires moderator or admin role."""
    return await service.create_initiative(user, user.access_token, payload)


@router.post(
    "/initiatives/pledge",
    response_model=InitiativeParticipationDomain,
    status_code=status.HTTP_201_CREATED,
)
async def pledge_initiative(
    payload: PledgeInitiativeRequest,
    user: CurrentUser,
    service: CommunityServiceDep,
) -> InitiativeParticipationDomain:
    """Pledge household or personal participation in a clean air initiative."""
    return await service.pledge_initiative(user, user.access_token, payload)
