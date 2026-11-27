"""Account deletion. Requires the server-only service-role key because deleting an auth user is
an administrative Supabase operation. Households that still have other members are never removed."""

from __future__ import annotations

import logging
from uuid import UUID

import httpx

from app.core.config import Settings
from app.core.exceptions import (
    ConflictError,
    NotConfiguredError,
    ServiceUnavailableError,
)
from app.core.security import AuthenticatedUser
from app.domain.vocab import MemberRole
from app.repositories.households import HouseholdRepository

logger = logging.getLogger("app.account")


class AccountService:
    def __init__(
        self, repo: HouseholdRepository, settings: Settings, client: httpx.AsyncClient
    ) -> None:
        self._repo = repo
        self._settings = settings
        self._client = client

    async def delete_account(self, user: AuthenticatedUser) -> None:
        key = self._settings.supabase_service_role_key
        admin_base = self._settings.auth_admin_base_url
        if key is None or admin_base is None:
            raise NotConfiguredError(
                "Account deletion is not enabled on this server. Contact the operator."
            )
        rows = await self._repo.list_rows(user.access_token)
        owned: list[UUID] = []
        for row in rows:
            for membership in row.get("household_memberships") or []:
                if membership["user_id"] == str(user.id) and membership["role"] == MemberRole.OWNER:
                    owned.append(UUID(row["id"]))
        counts = await self._repo.member_counts(user.access_token, owned)
        shared = [hid for hid in owned if counts.get(hid, 0) > 1]
        if shared:
            raise ConflictError(
                "You own households that have other members. Remove those members or delete the "
                "households first.",
                details={"shared_households": len(shared)},
            )
        for household_id in owned:
            await self._repo.delete(user.access_token, household_id)
        try:
            response = await self._client.delete(
                f"{admin_base}/users/{user.id}",
                headers={
                    "apikey": key.get_secret_value(),
                    "Authorization": f"Bearer {key.get_secret_value()}",
                },
            )
        except httpx.HTTPError as exc:
            raise ServiceUnavailableError("The account could not be deleted right now.") from exc
        if not response.is_success:
            raise ServiceUnavailableError("The account could not be deleted right now.")
        logger.info("account deleted", extra={"owned_households_removed": len(owned)})
