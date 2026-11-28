"""Household persistence through PostgREST with user-scoped credentials (RLS enforced)."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from app.integrations.supabase_rest import SupabaseRest

_FULL_SELECT = (
    "id,display_name,timezone,created_at,updated_at,"
    "household_memberships(user_id,role),"
    "household_preferences(*),saved_locations(*),commute_profiles(*)"
)
_LIST_SELECT = (
    "id,display_name,created_at,household_memberships(user_id,role),"
    "saved_locations(label,is_primary)"
)


def _one(value: Any) -> dict[str, Any] | None:
    if isinstance(value, list):
        return value[0] if value else None
    return value if isinstance(value, dict) else None


class HouseholdRepository:
    def __init__(self, db: SupabaseRest) -> None:
        self._db = db

    async def list_rows(self, token: str) -> list[dict[str, Any]]:
        rows = await self._db.request(
            "GET", "households", token, params={"select": _LIST_SELECT, "order": "created_at.desc"}
        )
        return list(rows or [])

    async def get_row(self, token: str, household_id: UUID) -> dict[str, Any] | None:
        rows = await self._db.request(
            "GET",
            "households",
            token,
            params={"id": f"eq.{household_id}", "select": _FULL_SELECT, "limit": "1"},
        )
        if not rows:
            return None
        row: dict[str, Any] = rows[0]
        row["household_preferences"] = _one(row.get("household_preferences"))
        row["commute_profiles"] = _one(row.get("commute_profiles"))
        locations = row.get("saved_locations") or []
        if isinstance(locations, dict):
            locations = [locations]
        row["saved_locations"] = next((x for x in locations if x.get("is_primary")), None) or (
            locations[0] if locations else None
        )
        return row

    async def create(self, token: str, request_id: UUID, profile: dict[str, Any]) -> UUID:
        result = await self._db.request(
            "POST",
            "rpc/create_household_profile",
            token,
            json={"p_client_request_id": str(request_id), "p_profile": profile},
        )
        return UUID(str(result))

    async def update(self, token: str, household_id: UUID, profile: dict[str, Any]) -> None:
        await self._db.request(
            "POST",
            "rpc/update_household_profile",
            token,
            json={"p_household_id": str(household_id), "p_profile": profile},
        )

    async def delete(self, token: str, household_id: UUID) -> bool:
        rows = await self._db.request(
            "DELETE",
            "households",
            token,
            params={"id": f"eq.{household_id}"},
            prefer="return=representation",
        )
        return bool(rows)

    async def member_counts(self, token: str, household_ids: list[UUID]) -> dict[UUID, int]:
        if not household_ids:
            return {}
        ids = ",".join(str(i) for i in household_ids)
        rows = await self._db.request(
            "GET",
            "household_memberships",
            token,
            params={"household_id": f"in.({ids})", "select": "household_id,user_id"},
        )
        counts: dict[UUID, int] = {}
        for row in rows or []:
            key = UUID(row["household_id"])
            counts[key] = counts.get(key, 0) + 1
        return counts
