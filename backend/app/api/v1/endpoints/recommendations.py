from __future__ import annotations

import logging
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
from app.services.households import HouseholdService

router = APIRouter(prefix="/recommendations", tags=["recommendations"])
logger = logging.getLogger("app.api.recommendations")

METHODOLOGY_VERSION = "SaansSaathi-Deterministic-Rules-v1.0.0"
ADVISORY_DISCLAIMER = (
    "Recommendations are deterministic advisory guidelines based on official CPCB and health"
    " authority standards. They do not constitute individualized medical diagnosis or clinical"
    " treatment."
)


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
    eval_aqi: int | None = None
    eval_pm2_5: float | None = None
    has_children = False
    has_older_adults = False
    has_commute = False
    activity_flags: list[str] = []
    budget: int | None = None
    household_id: UUID | None = None
    is_authenticated = False

    # 1. Authenticated Evaluation Branch (Fail-Closed, Non-Spoofable)
    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:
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

        is_authenticated = True
        summaries = await household_service.list_households(user)
        if summaries:
            target_hid = (
                payload.household_id if payload and payload.household_id else summaries[0].id
            )
            hh = await household_service.get_household(user, target_hid)
            household_id = hh.id

            # Demographic facts derived directly from verified household record
            has_children = hh.member_groups.children > 0
            has_older_adults = hh.member_groups.older_adults > 0
            has_commute = hh.commute is not None
            budget = hh.monthly_budget_inr

            act = hh.activity_preferences
            if act.morning_exercise:
                activity_flags.append("morning_exercise")
            if act.evening_exercise:
                activity_flags.append("evening_exercise")
            if act.work_commute:
                activity_flags.append("work_commute")
            if act.school_commute:
                activity_flags.append("school_commute")

            # Resolve verified environmental data from household's saved primary location.
            # Client-supplied AQI/PM2.5 cannot override trusted backend environmental data.
            loc = hh.location
            if loc and loc.latitude_rounded is not None and loc.longitude_rounded is not None:
                summary = await env_service.get_summary(
                    latitude=loc.latitude_rounded,
                    longitude=loc.longitude_rounded,
                    locality=loc.locality,
                    city=loc.city,
                    region=loc.region,
                )
                if summary.aqi and summary.aqi.aqi is not None:
                    eval_aqi = summary.aqi.aqi
                for p in summary.pollutants:
                    if p.key == "pm2_5" and p.value is not None:
                        eval_pm2_5 = p.value

    # 2. Anonymous / Public Exploration Evaluation Branch
    if not is_authenticated:
        eval_aqi = payload.aqi if payload else None
        eval_pm2_5 = payload.pm2_5 if payload else None
        budget = payload.monthly_budget_inr if payload else None
        has_commute = payload.has_commute if payload and payload.has_commute is not None else False

        if payload and payload.member_groups:
            has_children = payload.member_groups.children > 0
            has_older_adults = payload.member_groups.older_adults > 0

        if payload and payload.activity_preferences:
            pref = payload.activity_preferences
            if pref.morning_exercise:
                activity_flags.append("morning_exercise")
            if pref.evening_exercise:
                activity_flags.append("evening_exercise")
            if pref.work_commute:
                activity_flags.append("work_commute")
            if pref.school_commute:
                activity_flags.append("school_commute")
            if pref.grocery_trips:
                activity_flags.append("grocery_trips")

        # If AQI missing but coordinates provided, resolve live summary
        if eval_aqi is None and payload and payload.latitude and payload.longitude:
            try:
                summary = await env_service.get_summary(
                    latitude=payload.latitude,
                    longitude=payload.longitude,
                    locality=None,
                    city="Delhi",
                    region=None,
                )
                if summary.aqi and summary.aqi.aqi is not None:
                    eval_aqi = summary.aqi.aqi
                for p in summary.pollutants:
                    if p.key == "pm2_5" and p.value is not None:
                        eval_pm2_5 = p.value
            except Exception:
                logger.warning("Failed to resolve AQI for coordinates in payload", exc_info=True)

    # 3. Validation: AQI must be known
    if eval_aqi is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Air Quality Index (AQI) or valid coordinates are required to evaluate"
                " household recommendations."
            ),
        )

    _cat_enum, cat_display = get_aqi_category(eval_aqi)

    context: dict[str, Any] = {
        "aqi": eval_aqi,
        "pm2_5": eval_pm2_5,
        "has_children": has_children,
        "has_older_adults": has_older_adults,
        "is_vulnerable": has_children or has_older_adults,
        "has_commute": has_commute,
        "activity_flags": sorted(set(activity_flags)),
        "monthly_budget_inr": budget,
    }

    matched, context_hash, evaluated_count, matched_count = engine.evaluate(context)

    # 4. Recommendation Persistence for Authenticated Households
    if is_authenticated and household_id and credentials and credentials.credentials:
        try:
            await db.request(
                "POST",
                "recommendation_evaluations",
                credentials.credentials,
                json={
                    "household_id": str(household_id),
                    "aqi": eval_aqi,
                    "dominant_pollutant": "pm2_5",
                    "applicable_rules": [r.model_dump(mode="json") for r in matched],
                    "input_context_hash": context_hash,
                },
            )
        except Exception:
            logger.warning("Failed to persist recommendation evaluation to database", exc_info=True)

    return RecommendationEvaluationResponse(
        household_id=household_id,
        evaluated_at=datetime.now(UTC),
        input_context_hash=context_hash,
        aqi_used=eval_aqi,
        aqi_category_used=cat_display,
        recommendations=matched,
        rules_evaluated_count=evaluated_count,
        rules_matched_count=matched_count,
        methodology_version=METHODOLOGY_VERSION,
        disclaimer=ADVISORY_DISCLAIMER,
    )


@router.get("/rules", response_model=list[dict[str, Any]])
def list_rules(engine: DecisionEngineDep) -> list[dict[str, Any]]:
    return engine.rules
