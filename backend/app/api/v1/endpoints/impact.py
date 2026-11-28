"""FastAPI endpoint routes for Phase 10: Pollution Exposure & Sustainability Impact Simulator.

AUDIT FIX P10-BUG-001 (2026-11-28): All endpoints now require authenticated user.
  - /exposure-proxy: stateless educational calculator (auth required for API consistency
    and to prevent anonymous abuse; calculation itself is stateless).
  - /commute: stateless modal-shift calculator (auth required as above).
  - /factors: public reference data (auth optional; still required for consistency).
  Household-specific persistence would additionally require household membership check.
"""

from __future__ import annotations

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, ImpactServiceDep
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
    _user: CurrentUser,
    service: ImpactServiceDep,
) -> ExposureProxyResponse:
    """Calculate time-weighted particulate exposure proxy across daily activity segments.

    Requires authentication. The calculation is stateless; values are user-provided
    assumptions labelled as such in the response disclaimer.
    """
    return service.calculate_exposure_proxy(body)


@router.post(
    "/commute",
    response_model=CommuteComparisonResponse,
    status_code=status.HTTP_200_OK,
)
async def compare_commute_modes(
    body: CommuteComparisonRequest,
    _user: CurrentUser,
    service: ImpactServiceDep,
) -> CommuteComparisonResponse:
    """Evaluate commute modal shift: emissions difference, cost difference, and source citations.

    Requires authentication. CO2 and PM2.5 differences are signed:
    positive = baseline is worse (alternative saves emissions),
    negative = alternative has higher emissions than baseline.
    """
    return service.compare_commute(body)


@router.get(
    "/factors",
    response_model=list[EmissionFactorDomain],
    status_code=status.HTTP_200_OK,
)
async def list_emission_factors(
    _user: CurrentUser,
    service: ImpactServiceDep,
) -> list[EmissionFactorDomain]:
    """Retrieve versioned transport emission and cost reference factors with source citations."""
    return service.list_emission_factors()
