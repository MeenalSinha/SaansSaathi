"""Indoor Air Quality Assistant API endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import CurrentUser, IndoorServiceDep, bearer_scheme
from app.core.exceptions import AuthenticationError
from app.domain.indoor.contracts import (
    CreateRoomRequest,
    EstimateCADRRequest,
    EstimateCADRResponse,
    RoomProfileDomain,
    SourceControlGuidance,
    UpdateRoomRequest,
)

router = APIRouter(prefix="/indoor", tags=["indoor-air"])


def _extract_token(credentials: HTTPAuthorizationCredentials | None) -> str:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise AuthenticationError("Authentication token is required.")
    return credentials.credentials


@router.post("/estimate", response_model=EstimateCADRResponse)
async def estimate_cadr(
    payload: EstimateCADRRequest,
    service: IndoorServiceDep,
) -> EstimateCADRResponse:
    """Calculate room volume, recommended CADR, and evaluate purifier adequacy."""
    return service.calculate_cadr(payload)


@router.get("/guidance", response_model=list[SourceControlGuidance])
async def get_source_control_guidance(
    service: IndoorServiceDep,
) -> list[SourceControlGuidance]:
    """Retrieve evidence-based source-control guidance catalogue across budget tiers."""
    return service.get_source_control_guidance()


@router.get("/rooms", response_model=list[RoomProfileDomain])
async def list_room_profiles(
    user: CurrentUser,
    service: IndoorServiceDep,
    household_id: Annotated[
        str | None, Query(description="Optional explicit household ID filter.")
    ] = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> list[RoomProfileDomain]:
    """List saved room profiles for the authenticated household."""
    token = _extract_token(credentials)
    return await service.list_rooms(user, token, household_id)


@router.post("/rooms", response_model=RoomProfileDomain, status_code=status.HTTP_201_CREATED)
async def create_room_profile(
    payload: CreateRoomRequest,
    user: CurrentUser,
    service: IndoorServiceDep,
    household_id: Annotated[
        str | None, Query(description="Optional explicit household ID target.")
    ] = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> RoomProfileDomain:
    """Create a new room profile for the authenticated household."""
    token = _extract_token(credentials)
    return await service.create_room(user, token, payload, household_id)


@router.patch("/rooms/{room_id}", response_model=RoomProfileDomain)
async def update_room_profile(
    room_id: str,
    payload: UpdateRoomRequest,
    user: CurrentUser,
    service: IndoorServiceDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> RoomProfileDomain:
    """Update an existing room profile."""
    token = _extract_token(credentials)
    return await service.update_room(user, token, room_id, payload)


@router.delete("/rooms/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_room_profile(
    room_id: str,
    user: CurrentUser,
    service: IndoorServiceDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> None:
    """Delete a room profile."""
    token = _extract_token(credentials)
    await service.delete_room(user, token, room_id)
