from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status

from app.api.deps import CurrentUser, get_household_service
from app.schemas.common import Envelope, envelope
from app.schemas.household import HouseholdCreate, HouseholdOut, HouseholdSummary, HouseholdUpdate
from app.services.households import HouseholdService

router = APIRouter(prefix="/households", tags=["households"])
Service = Annotated[HouseholdService, Depends(get_household_service)]


@router.get("", response_model=Envelope[list[HouseholdSummary]], summary="List my households")
async def list_households(user: CurrentUser, service: Service) -> Envelope[list[HouseholdSummary]]:
    return envelope(await service.list_households(user))


@router.post(
    "",
    response_model=Envelope[HouseholdOut],
    status_code=status.HTTP_201_CREATED,
    summary="Create a household atomically (idempotent on client_request_id)",
)
async def create_household(
    body: HouseholdCreate, user: CurrentUser, service: Service
) -> Envelope[HouseholdOut]:
    return envelope(await service.create(user, body))


@router.get("/{household_id}", response_model=Envelope[HouseholdOut], summary="Get a household")
async def get_household(
    household_id: UUID, user: CurrentUser, service: Service
) -> Envelope[HouseholdOut]:
    return envelope(await service.get_household(user, household_id))


@router.put(
    "/{household_id}", response_model=Envelope[HouseholdOut], summary="Replace household profile"
)
async def update_household(
    household_id: UUID, body: HouseholdUpdate, user: CurrentUser, service: Service
) -> Envelope[HouseholdOut]:
    return envelope(await service.update(user, household_id, body))


@router.delete(
    "/{household_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a household (owner)"
)
async def delete_household(household_id: UUID, user: CurrentUser, service: Service) -> Response:
    await service.delete(user, household_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
