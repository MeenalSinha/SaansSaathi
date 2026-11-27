from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, get_location_service
from app.schemas.common import Envelope, envelope
from app.schemas.location import LocationSearchResult
from app.services.locations import LocationService

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get(
    "/search",
    response_model=Envelope[LocationSearchResult],
    summary="Search places through the live geocoding provider",
)
async def search_locations(
    user: CurrentUser,
    service: Annotated[LocationService, Depends(get_location_service)],
    q: Annotated[str, Query(max_length=200, description="City or locality name")],
) -> Envelope[LocationSearchResult]:
    return envelope(await service.search(user.id, q))
