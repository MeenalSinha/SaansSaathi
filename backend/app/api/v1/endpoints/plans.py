"""Daily Routine Planner API endpoints."""

from __future__ import annotations

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import (
    CurrentUser,
    DailyPlannerServiceDep,
    bearer_scheme,
)
from app.core.exceptions import AuthenticationError
from app.domain.planner.contracts import (
    ActivityItemDomain,
    CreatePlanRequest,
    DailyPlanDomain,
    UpdateActivityStatusRequest,
)

router = APIRouter(prefix="/plans", tags=["daily-planner"])


def _extract_token(credentials: HTTPAuthorizationCredentials | None) -> str:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise AuthenticationError("Authentication token is required.")
    return credentials.credentials


@router.post("/daily", response_model=DailyPlanDomain, status_code=status.HTTP_201_CREATED)
async def generate_daily_plan(
    user: CurrentUser,
    service: DailyPlannerServiceDep,
    payload: CreatePlanRequest | None = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> DailyPlanDomain:
    """Generate or regenerate an hour-by-hour daily routine plan for a household."""
    token = _extract_token(credentials)
    plan_date = payload.plan_date if payload else None
    household_id = payload.household_id if payload else None
    return await service.generate_plan(user, token, plan_date, household_id)


@router.get("/daily", response_model=DailyPlanDomain)
async def get_daily_plan(
    user: CurrentUser,
    service: DailyPlannerServiceDep,
    plan_date: Annotated[
        date | None,
        Query(description="Date for the plan (YYYY-MM-DD). Defaults to current date in Delhi."),
    ] = None,
    household_id: Annotated[
        str | None, Query(description="Optional explicit household ID filter.")
    ] = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> DailyPlanDomain:
    """Retrieve active daily routine plan for a specified date (or today)."""
    token = _extract_token(credentials)
    return await service.get_plan(user, token, plan_date, household_id)


@router.patch("/activities/{activity_id}", response_model=ActivityItemDomain)
async def update_activity_status(
    activity_id: str,
    payload: UpdateActivityStatusRequest,
    user: CurrentUser,
    service: DailyPlannerServiceDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> ActivityItemDomain:
    """Update activity status (accept, dismiss, complete, or reschedule)."""
    token = _extract_token(credentials)
    return await service.update_activity(user, token, activity_id, payload)
