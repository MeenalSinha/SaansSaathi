"""Privacy, DPDP Compliance, Data Export, Erasure and Audit Logging Service (Phase 15).

Rules & Safeguards:
1. DPDP Act 2023 / GDPR Compliance: Explicit consent tracking with audit trail.
2. Full Data Portability: User data export gathers all profile, routine, plan,
   and preference records.
3. Fail-Closed Privacy: Only the authenticated user can access their consents or export their data.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.domain.privacy.contracts import (
    ConsentRecordDomain,
    ConsentType,
    PrivacyRequestDomain,
    PrivacyRequestStatus,
    PrivacyRequestType,
    RecordConsentRequest,
    UserDataExportDomain,
)
from app.integrations.supabase_rest import SupabaseRest

logger = logging.getLogger("app.privacy_service")


class PrivacyService:
    def __init__(self, settings: Settings, db: SupabaseRest) -> None:
        self._settings = settings
        self._db = db

    def _now(self) -> datetime:
        tz = ZoneInfo(self._settings.default_timezone)
        return datetime.now(tz)

    def _now_iso(self) -> str:
        return self._now().isoformat()

    async def log_audit_event(
        self,
        token: str,
        actor_id: UUID | None,
        action: str,
        resource_type: str,
        resource_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> None:
        """Appends an immutable security audit record."""
        try:
            row = {
                "id": str(uuid4()),
                "actor_id": str(actor_id) if actor_id else None,
                "action": action,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "metadata": metadata or {},
                "created_at": self._now_iso(),
            }
            await self._db.request("POST", "audit_events", token, json=row)
        except Exception:
            logger.warning("Failed to record audit event: action=%s", action, exc_info=True)

    async def list_consents(self, user: AuthenticatedUser, token: str) -> list[ConsentRecordDomain]:
        rows = await self._db.request(
            "GET",
            "consent_records",
            token,
            params={
                "user_id": f"eq.{user.id}",
                "order": "created_at.desc",
            },
        )
        return [
            ConsentRecordDomain(
                id=UUID(r["id"]),
                user_id=UUID(r["user_id"]),
                consent_type=ConsentType(r["consent_type"]),
                granted=bool(r["granted"]),
                ip_coarse=r.get("ip_coarse"),
                user_agent=r.get("user_agent"),
                created_at=datetime.fromisoformat(r["created_at"]),
                revoked_at=datetime.fromisoformat(r["revoked_at"]) if r.get("revoked_at") else None,
            )
            for r in (rows or [])
        ]

    async def record_consent(
        self, user: AuthenticatedUser, token: str, request: RecordConsentRequest
    ) -> ConsentRecordDomain:
        now_dt = self._now()
        now_str = now_dt.isoformat()
        row_id = uuid4()
        row = {
            "id": str(row_id),
            "user_id": str(user.id),
            "consent_type": request.consent_type.value,
            "granted": request.granted,
            "ip_coarse": request.ip_coarse,
            "user_agent": request.user_agent,
            "created_at": now_str,
            "revoked_at": None if request.granted else now_str,
        }
        await self._db.request("POST", "consent_records", token, json=row)

        await self.log_audit_event(
            token=token,
            actor_id=user.id,
            action="record_consent",
            resource_type="consent_records",
            resource_id=str(row_id),
            metadata={"consent_type": request.consent_type.value, "granted": request.granted},
        )

        return ConsentRecordDomain(
            id=row_id,
            user_id=user.id,
            consent_type=request.consent_type,
            granted=request.granted,
            ip_coarse=request.ip_coarse,
            user_agent=request.user_agent,
            created_at=now_dt,
            revoked_at=None if request.granted else now_dt,
        )

    async def export_user_data(self, user: AuthenticatedUser, token: str) -> UserDataExportDomain:
        """Gathers all household, membership, routine, and preference data for the user."""
        memberships = (
            await self._db.request(
                "GET", "household_memberships", token, params={"user_id": f"eq.{user.id}"}
            )
            or []
        )
        household_ids = [m["household_id"] for m in memberships]

        households: list[dict[str, Any]] = []
        daily_plans: list[dict[str, Any]] = []
        notification_prefs: list[dict[str, Any]] = []

        if household_ids:
            in_clause = f"in.({','.join(household_ids)})"
            households = (
                await self._db.request("GET", "households", token, params={"id": in_clause}) or []
            )
            daily_plans = (
                await self._db.request(
                    "GET", "daily_plans", token, params={"household_id": in_clause}
                )
                or []
            )
            notification_prefs = (
                await self._db.request(
                    "GET", "notification_preferences", token, params={"household_id": in_clause}
                )
                or []
            )

        consents = (
            await self._db.request(
                "GET", "consent_records", token, params={"user_id": f"eq.{user.id}"}
            )
            or []
        )

        export = UserDataExportDomain(
            user_id=user.id,
            exported_at=self._now(),
            households=households,
            memberships=memberships,
            daily_plans=daily_plans,
            notification_preferences=notification_prefs,
            consents=consents,
        )

        # Record completed privacy request
        req_id = uuid4()
        req_row = {
            "id": str(req_id),
            "user_id": str(user.id),
            "request_type": PrivacyRequestType.EXPORT.value,
            "status": PrivacyRequestStatus.COMPLETED.value,
            "data_payload": export.model_dump(mode="json"),
            "created_at": self._now_iso(),
            "completed_at": self._now_iso(),
        }
        await self._db.request("POST", "privacy_requests", token, json=req_row)

        await self.log_audit_event(
            token=token,
            actor_id=user.id,
            action="export_user_data",
            resource_type="privacy_requests",
            resource_id=str(req_id),
        )

        return export

    async def request_erasure(self, user: AuthenticatedUser, token: str) -> PrivacyRequestDomain:
        """Submits an account and data erasure request under DPDP / GDPR right to be forgotten."""
        now_dt = self._now()
        req_id = uuid4()
        req_row = {
            "id": str(req_id),
            "user_id": str(user.id),
            "request_type": PrivacyRequestType.ERASURE.value,
            "status": PrivacyRequestStatus.PENDING.value,
            "data_payload": {"reason": "User requested account and data purge"},
            "created_at": now_dt.isoformat(),
            "completed_at": None,
        }
        await self._db.request("POST", "privacy_requests", token, json=req_row)

        await self.log_audit_event(
            token=token,
            actor_id=user.id,
            action="request_data_erasure",
            resource_type="privacy_requests",
            resource_id=str(req_id),
        )

        return PrivacyRequestDomain(
            id=req_id,
            user_id=user.id,
            request_type=PrivacyRequestType.ERASURE,
            status=PrivacyRequestStatus.PENDING,
            data_payload=req_row["data_payload"],
            created_at=now_dt,
            completed_at=None,
        )
