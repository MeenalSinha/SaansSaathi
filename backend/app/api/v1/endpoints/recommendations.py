from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import (
    DecisionEngineDep,
    EnvironmentalServiceDep,
    SettingsDep,
    bearer_scheme,
    get_household_service,
)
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
    payload: RecommendationEvaluationRequest | None = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> RecommendationEvaluationResponse:
    eval_aqi: int | None = payload.aqi if payload else None
    eval_pm2_5: float | None = payload.pm2_5 if payload else None
    has_children = False
    has_older_adults = False
    has_commute = payload.has_commute if payload and payload.has_commute is not None else False
    activity_flags: list[str] = []
    budget: int | None = payload.monthly_budget_inr if payload else None
    household_id = payload.household_id if payload else None

    # If payload provided member groups, map them
    if payload and payload.member_groups:
        has_children = payload.member_groups.children > 0
        has_older_adults = payload.member_groups.older_adults > 0

    # If payload provided activity preferences, extract flags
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

    # If authenticated, enrich with household profile and saved location if needed
    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:
        try:
            jwks = request.app.state.jwks
            if jwks:
                user = await verify_access_token(credentials.credentials, settings, jwks)
                summaries = await household_service.list_households(user)
                if summaries:
                    target_hid = household_id or summaries[0].id
                    hh = await household_service.get_household(user, target_hid)
                    household_id = hh.id

                    if payload is None or payload.member_groups is None:
                        has_children = hh.member_groups.children > 0
                        has_older_adults = hh.member_groups.older_adults > 0

                    if payload is None or payload.activity_preferences is None:
                        act = hh.activity_preferences
                        if act.morning_exercise:
                            activity_flags.append("morning_exercise")
                        if act.evening_exercise:
                            activity_flags.append("evening_exercise")
                        if act.work_commute:
                            activity_flags.append("work_commute")
                        if act.school_commute:
                            activity_flags.append("school_commute")

                    if payload is None or payload.has_commute is None:
                        has_commute = hh.commute is not None

                    if payload is None or payload.monthly_budget_inr is None:
                        budget = hh.monthly_budget_inr

                    # If AQI was not passed, resolve from live environmental summary for household
                    if eval_aqi is None and hh.location:
                        loc = hh.location
                        if loc.latitude_rounded is not None and loc.longitude_rounded is not None:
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
        except Exception:
            logger.warning("Failed to enrich recommendation context from household", exc_info=True)

    # If AQI still missing and coordinates were provided in payload, fetch summary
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
