"""Deterministic CPCB and environmental health recommendation endpoints.

Evaluates evidence-based, rule-driven protective actions against ambient
air pollution, tailored to household vulnerability profiles and real-time AQI.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import (
    DecisionEngineDep,
    EnvironmentalServiceDep,
    SettingsDep,
    SupabaseRestDep,
    bearer_scheme,
    get_household_service,
)
from app.core.exceptions import AuthenticationError
from app.core.security import verify_access_token
from app.schemas.recommendations import (
    RecommendationEvaluationRequest,
    RecommendationEvaluationResponse,
)
from app.services.aqi_calculator import get_aqi_category
from app.services.environmental_service import EnvironmentalService
from app.services.households import HouseholdService

router = APIRouter(prefix="/recommendations", tags=["recommendations"])
logger = logging.getLogger("app.api.recommendations")

METHODOLOGY_VERSION = "SaansSaathi-Deterministic-Rules-v1.0.0"
ADVISORY_DISCLAIMER = (
    "Recommendations are deterministic advisory guidelines based on official CPCB and health"
    " authority standards. They do not constitute individualized medical diagnosis or clinical"
    " treatment."
)

_ACTIVITY_ATTRS = (
    "morning_exercise",
    "evening_exercise",
    "work_commute",
    "school_commute",
    "grocery_trips",
)


@dataclass
class EvaluationFacts:
    """Demographic and environmental facts used for rules engine evaluation."""

    aqi: int | None = None
    pm2_5: float | None = None
    has_children: bool = False
    has_older_adults: bool = False
    has_commute: bool = False
    activity_flags: list[str] = field(default_factory=list)
    budget: int | None = None
    household_id: UUID | None = None
    is_authenticated: bool = False


def _extract_activity_flags(pref: Any) -> list[str]:
    """Extract active routine flags from household or request activity preferences."""
    if not pref:
        return []
    return [name for name in _ACTIVITY_ATTRS if getattr(pref, name, False)]


async def _resolve_coordinates_aqi(
    env_service: EnvironmentalService,
    lat: float | None,
    lon: float | None,
    locality: str | None = None,
    city: str = "Delhi",
    region: str | None = None,
) -> tuple[int | None, float | None]:
    """Resolve live AQI and PM2.5 observation for given coordinates."""
    if lat is None or lon is None:
        return None, None
    try:
        summary = await env_service.get_summary(
            latitude=lat, longitude=lon, locality=locality, city=city, region=region
        )
        aqi = summary.aqi.aqi if summary.aqi else None
        pm25 = next(
            (p.value for p in summary.pollutants if p.key == "pm2_5" and p.value is not None),
            None,
        )
        return aqi, pm25
    except Exception:
        logger.warning("Failed to resolve AQI for coordinates (%s, %s)", lat, lon, exc_info=True)
        return None, None


async def _extract_authenticated_facts(
    request: Request,
    credentials: HTTPAuthorizationCredentials,
    settings: SettingsDep,
    household_service: HouseholdService,
    env_service: EnvironmentalService,
    payload: RecommendationEvaluationRequest | None,
) -> EvaluationFacts:
    """Verify caller token and extract household demographics and environmental facts."""
    jwks = request.app.state.jwks
    if not jwks:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication provider is unavailable.",
        )
    try:
        user = await verify_access_token(credentials.credentials, settings, jwks)
    except AuthenticationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication credentials.",
        ) from exc

    facts = EvaluationFacts(is_authenticated=True)
    summaries = await household_service.list_households(user)
    if not summaries:
        return facts

    target_hid = payload.household_id if payload and payload.household_id else summaries[0].id
    hh = await household_service.get_household(user, target_hid)
    facts.household_id = hh.id
    facts.has_children = hh.member_groups.children > 0
    facts.has_older_adults = hh.member_groups.older_adults > 0
    facts.has_commute = hh.commute is not None
    facts.budget = hh.monthly_budget_inr
    facts.activity_flags = _extract_activity_flags(hh.activity_preferences)

    loc = hh.location
    if loc:
        aqi, pm25 = await _resolve_coordinates_aqi(
            env_service,
            loc.latitude_rounded,
            loc.longitude_rounded,
            loc.locality,
            loc.city,
            loc.region,
        )
        facts.aqi = aqi
        facts.pm2_5 = pm25

    return facts


async def _extract_anonymous_facts(
    payload: RecommendationEvaluationRequest | None,
    env_service: EnvironmentalService,
) -> EvaluationFacts:
    """Derive anonymous evaluation parameters from public request payload."""
    facts = EvaluationFacts(is_authenticated=False)
    if not payload:
        return facts

    facts.aqi = payload.aqi
    facts.pm2_5 = payload.pm2_5
    facts.budget = payload.monthly_budget_inr
    facts.has_commute = bool(payload.has_commute)

    if payload.member_groups:
        facts.has_children = payload.member_groups.children > 0
        facts.has_older_adults = payload.member_groups.older_adults > 0

    facts.activity_flags = _extract_activity_flags(payload.activity_preferences)

    if facts.aqi is None and payload.latitude and payload.longitude:
        aqi, pm25 = await _resolve_coordinates_aqi(env_service, payload.latitude, payload.longitude)
        facts.aqi = aqi
        facts.pm2_5 = pm25

    return facts


async def _persist_recommendation_evaluation(
    db: SupabaseRestDep,
    token: str,
    household_id: UUID,
    aqi: int,
    matched_rules: list[Any],
    context_hash: str,
) -> None:
    """Store audit record of recommendation evaluation for authenticated households."""
    try:
        await db.request(
            "POST",
            "recommendation_evaluations",
            token,
            json={
                "household_id": str(household_id),
                "aqi": aqi,
                "dominant_pollutant": "pm2_5",
                "applicable_rules": [r.model_dump(mode="json") for r in matched_rules],
                "input_context_hash": context_hash,
            },
        )
    except Exception:
        logger.warning("Failed to persist recommendation evaluation to database", exc_info=True)


@router.post("/evaluate", response_model=RecommendationEvaluationResponse)
async def evaluate_recommendations(
    request: Request,
    engine: DecisionEngineDep,
    env_service: EnvironmentalServiceDep,
    settings: SettingsDep,
    household_service: Annotated[HouseholdService, Depends(get_household_service)],
    db: SupabaseRestDep,
    payload: RecommendationEvaluationRequest | None = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> RecommendationEvaluationResponse:
    """Evaluate deterministic CPCB air quality and health protection guidelines.

    Tailors recommendations to household demographic vulnerabilities (infants, children,
    seniors) and real-time environmental context.
    """
    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:
        facts = await _extract_authenticated_facts(
            request, credentials, settings, household_service, env_service, payload
        )
    else:
        facts = await _extract_anonymous_facts(payload, env_service)

    if facts.aqi is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Air Quality Index (AQI) or valid coordinates are required to evaluate"
                " household recommendations."
            ),
        )

    _cat_enum, cat_display = get_aqi_category(facts.aqi)

    context: dict[str, Any] = {
        "aqi": facts.aqi,
        "pm2_5": facts.pm2_5,
        "has_children": facts.has_children,
        "has_older_adults": facts.has_older_adults,
        "is_vulnerable": facts.has_children or facts.has_older_adults,
        "has_commute": facts.has_commute,
        "activity_flags": sorted(set(facts.activity_flags)),
        "monthly_budget_inr": facts.budget,
    }

    matched, context_hash, evaluated_count, matched_count = engine.evaluate(context)

    if facts.is_authenticated and facts.household_id and credentials and credentials.credentials:
        await _persist_recommendation_evaluation(
            db, credentials.credentials, facts.household_id, facts.aqi, matched, context_hash
        )

    return RecommendationEvaluationResponse(
        household_id=facts.household_id,
        evaluated_at=datetime.now(UTC),
        input_context_hash=context_hash,
        aqi_used=facts.aqi,
        aqi_category_used=cat_display,
        recommendations=matched,
        rules_evaluated_count=evaluated_count,
        rules_matched_count=matched_count,
        methodology_version=METHODOLOGY_VERSION,
        disclaimer=ADVISORY_DISCLAIMER,
    )


@router.get("/rules", response_model=list[dict[str, Any]])
def list_rules(engine: DecisionEngineDep) -> list[dict[str, Any]]:
    """Return the complete catalog of deterministic health protection rules."""
    return engine.rules
