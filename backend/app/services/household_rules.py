"""Configurable business-rule validation applied on top of Pydantic structural validation."""

from __future__ import annotations

from app.core.config import Settings
from app.core.exceptions import ValidationFailedError
from app.schemas.household import HouseholdProfileIn


def enforce_limits(profile: HouseholdProfileIn, settings: Settings) -> None:
    problems: list[dict[str, str]] = []
    if profile.member_groups.total > settings.max_household_size:
        problems.append(
            {
                "field": "member_groups",
                "message": f"Household size cannot exceed {settings.max_household_size}.",
            }
        )
    if profile.monthly_budget_inr is not None and (
        profile.monthly_budget_inr > settings.max_monthly_budget_inr
    ):
        problems.append(
            {
                "field": "monthly_budget_inr",
                "message": f"Budget cannot exceed {settings.max_monthly_budget_inr}.",
            }
        )
    if profile.preferred_language not in settings.supported_languages:
        problems.append(
            {"field": "preferred_language", "message": "This language is not supported."}
        )
    if profile.commute is not None:
        commute = profile.commute
        if commute.distance_km_one_way > settings.max_commute_distance_km:
            problems.append(
                {
                    "field": "commute.distance_km_one_way",
                    "message": f"Distance cannot exceed {settings.max_commute_distance_km:g} km.",
                }
            )
        if commute.trips_per_week > settings.max_trips_per_week:
            problems.append(
                {
                    "field": "commute.trips_per_week",
                    "message": f"Trips per week cannot exceed {settings.max_trips_per_week}.",
                }
            )
        if commute.occupancy_persons > profile.member_groups.total + 11:
            problems.append(
                {"field": "commute.occupancy_persons", "message": "Occupancy is not plausible."}
            )
    if problems:
        raise ValidationFailedError(details=problems)
