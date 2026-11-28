"""FastAPI endpoint routes for Phase 10: Pollution Exposure & Sustainability Impact Simulator."""

from __future__ import annotations

from fastapi import APIRouter, status

from app.api.deps import ImpactServiceDep
from app.domain.impact.contracts import (
    CommuteComparisonRequest,
    CommuteComparisonResponse,
    EmissionFactorDomain,
    ExposureProxyRequest,
    ExposureProxyResponse,
)

router = APIRouter(prefix="/impact", tags=["impact"])


@router.post(
    "/exposure-proxy",
    response_model=ExposureProxyResponse,
    status_code=status.HTTP_200_OK,
)
async def calculate_exposure_proxy(
    body: ExposureProxyRequest,
    service: ImpactServiceDep,
) -> ExposureProxyResponse:
    """Calculate time-weighted particulate exposure proxy across daily activity segments."""
    return service.calculate_exposure_proxy(body)


@router.post(
    "/commute",
    response_model=CommuteComparisonResponse,
    status_code=status.HTTP_200_OK,
)
async def compare_commute_modes(
    body: CommuteComparisonRequest,
    service: ImpactServiceDep,
) -> CommuteComparisonResponse:
    """Evaluate commute modal shift emissions, fare/fuel savings, and in-transit exposure."""
    return service.compare_commute(body)


@router.get(
    "/factors",
    response_model=list[EmissionFactorDomain],
    status_code=status.HTTP_200_OK,
)
async def list_emission_factors(
    service: ImpactServiceDep,
) -> list[EmissionFactorDomain]:
    """Retrieve authoritative versioned transport emission and cost factors."""
    return service.list_emission_factors()
