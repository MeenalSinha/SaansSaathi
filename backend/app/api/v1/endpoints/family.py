"""Family Protection Intelligence endpoints (Phase 11).

Provides structured precautions adapted to coarse household member groups
(adults, children, older adults) and preference settings without collecting
individual medical histories or child identities.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, FamilyProtectionServiceDep
from app.domain.family.contracts import (
    FamilyPreferencesUpdate,
    FamilyProtectionSummary,
    FamilyRecommendationCard,
    TargetGroup,
)

router = APIRouter(prefix="/family", tags=["family"])


@router.get(
    "/protection",
    response_model=FamilyProtectionSummary,
    summary="Get Family Protection Summary",
    description=(
        "Retrieve today's family protection summary including environmental context, "
        "top priorities, and group-specific recommendation cards."
    ),
)
async def get_family_protection(
    user: CurrentUser,
    service: FamilyProtectionServiceDep,
    household_id: str | None = Query(None, description="Explicit household ID"),
) -> FamilyProtectionSummary:
    return await service.get_family_protection(user, user.access_token, household_id)


@router.patch(
    "/preferences",
    response_model=dict[str, Any],
    summary="Update Family Protection Preferences",
    description=(
        "Update coarse household member group counts (adults, children, older adults) "
        "and conservative guidance preferences."
    ),
)
async def update_family_preferences(
    user: CurrentUser,
    service: FamilyProtectionServiceDep,
    payload: FamilyPreferencesUpdate,
    household_id: str | None = Query(None, description="Explicit household ID"),
) -> dict[str, Any]:
    return await service.update_family_preferences(
        user,
        user.access_token,
        member_groups=payload.member_groups,
        conservative_guidance=payload.conservative_guidance,
        requested_hid=household_id,
    )


@router.get(
    "/recommendations",
    response_model=list[FamilyRecommendationCard],
    summary="List Family Recommendation Cards",
    description=(
        "Retrieve active family recommendation cards, optionally filtered by target "
        "group (children, older_adults, adults, general_household)."
    ),
)
async def list_family_recommendations(
    user: CurrentUser,
    service: FamilyProtectionServiceDep,
    target_group: TargetGroup | None = Query(None, description="Filter by target group"),
    household_id: str | None = Query(None, description="Explicit household ID"),
) -> list[FamilyRecommendationCard]:
    return await service.list_family_recommendations(
        user, user.access_token, target_group=target_group, requested_hid=household_id
    )
