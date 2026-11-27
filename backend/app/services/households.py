"""Household use-cases: authorisation checks complement (never replace) database RLS."""

from __future__ import annotations

import logging
from typing import Any
from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import AuthorizationError, NotFoundError
from app.core.security import AuthenticatedUser
from app.domain.vocab import MemberRole
from app.repositories.households import HouseholdRepository
from app.schemas.household import (
    ActivityPreferences,
    CommuteOut,
    HouseholdCreate,
    HouseholdOut,
    HouseholdProfileIn,
    HouseholdSummary,
    HouseholdUpdate,
    LocationOut,
    MemberGroups,
    ProfileCompletion,
    UnitPreferences,
)
from app.services.household_rules import enforce_limits

logger = logging.getLogger("app.households")

_COMPLETION_ITEMS = ("household_members", "location", "activities", "commute", "budget")


def _role_for(row: dict[str, Any], user: AuthenticatedUser) -> MemberRole:
    for membership in row.get("household_memberships") or []:
        if membership.get("user_id") == str(user.id):
            return MemberRole(membership["role"])
    raise NotFoundError()  # not a member: indistinguishable from "does not exist"


def compute_completion(out: dict[str, Any]) -> ProfileCompletion:
    activities: ActivityPreferences = out["activity_preferences"]
    done = {
        "household_members": True,
        "location": out["location"] is not None,
        "activities": activities.any_selected,
        "commute": out["commute"] is not None,
        "budget": out["monthly_budget_inr"] is not None,
    }
    completed = [k for k in _COMPLETION_ITEMS if done[k]]
    missing = [k for k in _COMPLETION_ITEMS if not done[k]]
    return ProfileCompletion(
        percent=round(100 * len(completed) / len(_COMPLETION_ITEMS)),
        completed=completed,
        missing=missing,
    )


class HouseholdService:
    def __init__(self, repo: HouseholdRepository, settings: Settings) -> None:
        self._repo = repo
        self._settings = settings

    def _rpc_payload(self, profile: HouseholdProfileIn) -> dict[str, Any]:
        payload = profile.model_dump(mode="json", exclude={"client_request_id"})
        payload["timezone"] = self._settings.default_timezone
        location = payload.get("location")
        if location is not None:
            decimals = self._settings.location_coordinate_decimals
            for key in ("latitude", "longitude"):
                value = location.pop(key)
                location[f"{key}_rounded"] = None if value is None else round(value, decimals)
            location.pop("confirmed", None)
        return payload

    async def list_households(self, user: AuthenticatedUser) -> list[HouseholdSummary]:
        rows = await self._repo.list_rows(user.access_token)
        summaries: list[HouseholdSummary] = []
        for row in rows:
            try:
                role = _role_for(row, user)
            except NotFoundError:
                continue
            locations = row.get("saved_locations") or []
            primary = next((x for x in locations if x.get("is_primary")), None)
            summaries.append(
                HouseholdSummary(
                    id=row["id"],
                    display_name=row.get("display_name"),
                    role=role,
                    locality_label=primary["label"] if primary else None,
                    created_at=row["created_at"],
                )
            )
        return summaries

    async def get_household(self, user: AuthenticatedUser, household_id: UUID) -> HouseholdOut:
        row = await self._repo.get_row(user.access_token, household_id)
        if row is None:
            raise NotFoundError("Household not found.")
        role = _role_for(row, user)
        prefs = row.get("household_preferences") or {}
        commute = row.get("commute_profiles")
        location = row.get("saved_locations")
        parts: dict[str, Any] = {
            "member_groups": MemberGroups.model_validate(prefs["member_groups"]),
            "activity_preferences": ActivityPreferences.model_validate(
                prefs.get("activity_preferences") or {}
            ),
            "monthly_budget_inr": prefs.get("monthly_budget_inr"),
            "commute": CommuteOut.model_validate(commute) if commute else None,
            "location": LocationOut.model_validate(location) if location else None,
        }
        return HouseholdOut(
            id=row["id"],
            display_name=row.get("display_name"),
            timezone=row["timezone"],
            role=role,
            created_at=row["created_at"],
            updated_at=row["updated_at"],
            preferred_language=prefs.get("preferred_language", self._settings.default_language),
            unit_preferences=UnitPreferences.model_validate(prefs.get("unit_preferences") or {}),
            completion=compute_completion(parts),
            **parts,
        )

    async def create(self, user: AuthenticatedUser, data: HouseholdCreate) -> HouseholdOut:
        enforce_limits(data, self._settings)
        household_id = await self._repo.create(
            user.access_token, data.client_request_id, self._rpc_payload(data)
        )
        logger.info("household created", extra={"household_id": str(household_id)})
        return await self.get_household(user, household_id)

    async def update(
        self, user: AuthenticatedUser, household_id: UUID, data: HouseholdUpdate
    ) -> HouseholdOut:
        enforce_limits(data, self._settings)
        await self.get_household(user, household_id)  # membership check -> 404 if not a member
        await self._repo.update(user.access_token, household_id, self._rpc_payload(data))
        return await self.get_household(user, household_id)

    async def delete(self, user: AuthenticatedUser, household_id: UUID) -> None:
        current = await self.get_household(user, household_id)
        if current.role != MemberRole.OWNER:
            raise AuthorizationError("Only a household owner can delete the household.")
        if not await self._repo.delete(user.access_token, household_id):
            raise AuthorizationError("The household could not be deleted.")
        logger.info("household deleted", extra={"household_id": str(household_id)})
