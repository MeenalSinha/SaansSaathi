from __future__ import annotations

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import (
    CurrentUser,
    NotificationServiceDep,
    WeeklyReportServiceDep,
)
from app.domain.notifications.contracts import (
    NotificationEventDomain,
    NotificationPreferencesDomain,
    UpdateNotificationPreferencesRequest,
    WeeklyReportDomain,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/preferences", response_model=NotificationPreferencesDomain)
async def get_preferences(
    user: CurrentUser,
    service: NotificationServiceDep,
    household_id: UUID = Query(...),
) -> NotificationPreferencesDomain:
    """Get household notification preferences (quiet hours, briefing times, overrides)."""
    return await service.get_preferences(user, user.access_token, household_id)


@router.patch("/preferences", response_model=NotificationPreferencesDomain)
async def update_preferences(
    payload: UpdateNotificationPreferencesRequest,
    user: CurrentUser,
    service: NotificationServiceDep,
    household_id: UUID = Query(...),
) -> NotificationPreferencesDomain:
    """Update notification preferences for a household."""
    return await service.update_preferences(user, user.access_token, household_id, payload)


@router.get("/inbox", response_model=list[NotificationEventDomain])
async def list_inbox(
    user: CurrentUser,
    service: NotificationServiceDep,
    household_id: UUID = Query(...),
    unread_only: bool = Query(default=False),
    limit: int = Query(default=50, le=100),
) -> list[NotificationEventDomain]:
    """List in-app notification events for a household."""
    return await service.list_inbox(
        user, user.access_token, household_id, unread_only=unread_only, limit=limit
    )


@router.patch("/inbox/{event_id}/read", response_model=NotificationEventDomain)
async def mark_as_read(
    event_id: UUID,
    user: CurrentUser,
    service: NotificationServiceDep,
) -> NotificationEventDomain:
    """Mark a notification event as read."""
    return await service.mark_as_read(user, user.access_token, event_id)


@router.post("/inbox/mark-all-read", status_code=status.HTTP_200_OK)
async def mark_all_read(
    user: CurrentUser,
    service: NotificationServiceDep,
    household_id: UUID = Query(...),
) -> dict[str, int]:
    """Mark all unread notification events for a household as read."""
    count = await service.mark_all_read(user, user.access_token, household_id)
    return {"marked_read_count": count}


@router.get("/reports/weekly", response_model=WeeklyReportDomain)
async def get_weekly_report(
    user: CurrentUser,
    weekly_service: WeeklyReportServiceDep,
    household_id: UUID = Query(...),
    week_start: date = Query(...),
) -> WeeklyReportDomain:
    """Retrieve or deterministically generate a weekly household environmental report."""
    return await weekly_service.get_or_generate_report(
        user, user.access_token, household_id, week_start
    )
