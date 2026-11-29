"""Community Air Intelligence & Collective Action Service (Phase 12).

Privacy Preservation Rules:
1. Zero Personal Profiling: Reports record coarse locality descriptions only;
   personal names, exact street addresses, and house/flat numbers are strictly prohibited.
2. Moderate-First Quality Assurance: Member reports default to 'pending_review'
   and require community moderator or administrator approval before public visibility.
3. Anti-Abuse Rate Limiting: Limits submissions per user to prevent denial-of-service
   or spamming.
"""

from __future__ import annotations

import logging
import re
from datetime import datetime, timedelta
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.exceptions import (
    AuthorizationError,
    NotFoundError,
    ValidationFailedError,
)
from app.core.security import AuthenticatedUser
from app.domain.community.contracts import (
    CommunityDashboardSummary,
    CommunityGroupDomain,
    CommunityInitiativeDomain,
    CommunityMembershipDomain,
    CommunityReportDomain,
    CommunityRole,
    CreateInitiativeRequest,
    CreateReportRequest,
    InitiativeActionType,
    InitiativeParticipationDomain,
    InitiativeStatus,
    ModerateReportRequest,
    ParticipationStatus,
    PledgeInitiativeRequest,
    ReportCategory,
    ReportSeverity,
    ReportStatus,
)
from app.integrations.supabase_rest import SupabaseRest

logger = logging.getLogger("app.community_service")

# Regex to detect precise house/door/flat/plot numbers in coarse locality or description
PRECISE_ADDRESS_PATTERN = re.compile(
    r"\b(flat\s*(?:no|num|#)?\s*[-/A-Za-z0-9]+|house\s*(?:no|num|#)?\s*[-/A-Za-z0-9]+|"
    r"door\s*(?:no|num|#)?\s*[-/A-Za-z0-9]+|apt\s*(?:no|num|#)?\s*[-/A-Za-z0-9]+|"
    r"plot\s*(?:no|num|#)?\s*[-/A-Za-z0-9]+|tower\s*[a-z0-9]+|block\s*[a-z0-9]+|"
    r"h\.?\s*no\.?\s*[-/A-Za-z0-9]+)\b",
    re.IGNORECASE,
)
PHONE_NUMBER_PATTERN = re.compile(r"\b(?:\+91[\-\s]?)?[6-9]\d{9}\b")
EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")


class CommunityService:
    """Service managing neighbourhood community groups, reporting, and collective action."""

    def __init__(self, settings: Settings, db: SupabaseRest) -> None:
        """Initialize the community engagement service."""
        self._settings = settings
        self._db = db

    def _now_iso(self) -> str:
        tz = ZoneInfo(self._settings.default_timezone)
        return datetime.now(tz).isoformat()

    async def _verify_household_membership(
        self, user: AuthenticatedUser, token: str, household_id: UUID
    ) -> None:
        """Verifies that the user actually belongs to the claimed household."""
        rows = await self._db.request(
            "GET",
            "household_memberships",
            token,
            params={
                "household_id": f"eq.{household_id}",
                "user_id": f"eq.{user.id}",
                "select": "role",
                "limit": "1",
            },
        )
        if not rows:
            raise AuthorizationError("You are not a verified member of this household.")

    # -------------------------------------------------------------------------
    # Groups
    # -------------------------------------------------------------------------

    async def list_groups(self, user: AuthenticatedUser, token: str) -> list[CommunityGroupDomain]:
        rows = await self._db.request(
            "GET",
            "community_groups",
            token,
            params={"select": "*", "order": "name.asc"},
        )
        groups = []
        for r in rows or []:
            count = 0
            if (
                "community_memberships" in r
                and isinstance(r["community_memberships"], list)
                and r["community_memberships"]
                and "count" in r["community_memberships"][0]
            ):
                count = r["community_memberships"][0]["count"]
            groups.append(
                CommunityGroupDomain(
                    id=UUID(r["id"]),
                    name=r["name"],
                    slug=r["slug"],
                    description=r["description"],
                    city=r["city"],
                    locality=r["locality"],
                    created_by=UUID(r["created_by"]) if r.get("created_by") else None,
                    created_at=datetime.fromisoformat(r["created_at"]),
                    updated_at=datetime.fromisoformat(r["updated_at"]),
                    member_count=count,
                )
            )
        return groups

    async def get_group(
        self, user: AuthenticatedUser, token: str, group_id: UUID
    ) -> CommunityGroupDomain:
        rows = await self._db.request(
            "GET",
            "community_groups",
            token,
            params={"id": f"eq.{group_id}", "select": "*"},
        )
        if not rows:
            raise NotFoundError(f"Community group {group_id} not found.")
        r = rows[0]
        count = 0
        if (
            "community_memberships" in r
            and isinstance(r["community_memberships"], list)
            and r["community_memberships"]
            and "count" in r["community_memberships"][0]
        ):
            count = r["community_memberships"][0]["count"]
        return CommunityGroupDomain(
            id=UUID(r["id"]),
            name=r["name"],
            slug=r["slug"],
            description=r["description"],
            city=r["city"],
            locality=r["locality"],
            created_by=UUID(r["created_by"]) if r.get("created_by") else None,
            created_at=datetime.fromisoformat(r["created_at"]),
            updated_at=datetime.fromisoformat(r["updated_at"]),
            member_count=count,
        )
        return CommunityGroupDomain(
            id=UUID(r["id"]),
            name=r["name"],
            slug=r["slug"],
            description=r["description"],
            city=r["city"],
            locality=r["locality"],
            created_by=UUID(r["created_by"]) if r.get("created_by") else None,
            created_at=datetime.fromisoformat(r["created_at"]),
            updated_at=datetime.fromisoformat(r["updated_at"]),
            member_count=count,
        )

    async def join_group(
        self,
        user: AuthenticatedUser,
        token: str,
        group_id: UUID,
        household_id: UUID | None = None,
    ) -> CommunityMembershipDomain:
        if household_id:
            await self._verify_household_membership(user, token, household_id)

        now_iso = self._now_iso()
        payload = {
            "group_id": str(group_id),
            "user_id": str(user.id),
            "household_id": str(household_id) if household_id else None,
            "role": CommunityRole.MEMBER.value,
            "joined_at": now_iso,
        }
        rows = await self._db.request(
            "POST",
            "community_memberships",
            token,
            json=payload,
            prefer="return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to join community collective.")
        r = rows[0]
        return CommunityMembershipDomain(
            id=UUID(r["id"]),
            group_id=UUID(r["group_id"]),
            user_id=UUID(r["user_id"]),
            household_id=UUID(r["household_id"]) if r.get("household_id") else None,
            role=CommunityRole(r["role"]),
            joined_at=datetime.fromisoformat(r["joined_at"]),
        )

    async def get_membership(
        self, user: AuthenticatedUser, token: str, group_id: UUID
    ) -> CommunityMembershipDomain | None:
        rows = await self._db.request(
            "GET",
            "community_memberships",
            token,
            params={"group_id": f"eq.{group_id}", "user_id": f"eq.{user.id}"},
        )
        if not rows:
            return None
        r = rows[0]
        return CommunityMembershipDomain(
            id=UUID(r["id"]),
            group_id=UUID(r["group_id"]),
            user_id=UUID(r["user_id"]),
            household_id=UUID(r["household_id"]) if r.get("household_id") else None,
            role=CommunityRole(r["role"]),
            joined_at=datetime.fromisoformat(r["joined_at"]),
        )

    # -------------------------------------------------------------------------
    # Pollution Reports
    # -------------------------------------------------------------------------

    async def create_report(
        self, user: AuthenticatedUser, token: str, req: CreateReportRequest
    ) -> CommunityReportDomain:
        if req.household_id:
            await self._verify_household_membership(user, token, req.household_id)

        # 1. Privacy preservation: check for exact door numbers, phones, or emails
        content_to_check = f"{req.coarse_locality} {req.description}"
        if (
            PRECISE_ADDRESS_PATTERN.search(content_to_check)
            or PHONE_NUMBER_PATTERN.search(content_to_check)
            or EMAIL_PATTERN.search(content_to_check)
        ):
            raise ValidationFailedError(
                "Precise street or house numbers are prohibited to protect resident privacy. "
                "Personal contact details (phone, email) and door-level numbers are not permitted. "
                "Please describe the general neighbourhood, landmark, or intersection instead."
            )

        # 2. Anti-abuse rate limiting: check recent reports by user within last 15 minutes
        tz = ZoneInfo(self._settings.default_timezone)
        fifteen_mins_ago = (datetime.now(tz) - timedelta(minutes=15)).isoformat()
        recent_rows = await self._db.request(
            "GET",
            "community_reports",
            token,
            params={
                "user_id": f"eq.{user.id}",
                "created_at": f"gte.{fifteen_mins_ago}",
                "select": "id",
                "limit": "4",
            },
        )
        if recent_rows and len(recent_rows) >= 3:
            raise ValidationFailedError(
                "Submission limit reached. To prevent abuse and false alarms, "
                "users are limited to 3 reports per 15 minutes."
            )

        # 3. Create report with status defaulting to pending_review
        now_iso = self._now_iso()
        report_id = str(uuid4())
        payload = {
            "id": report_id,
            "group_id": str(req.group_id),
            "user_id": str(user.id),
            "household_id": str(req.household_id) if req.household_id else None,
            "category": req.category.value,
            "coarse_locality": req.coarse_locality.strip(),
            "description": req.description.strip(),
            "status": ReportStatus.PENDING_REVIEW.value,
            "severity": req.severity.value,
            "created_at": now_iso,
            "updated_at": now_iso,
        }
        rows = await self._db.request(
            "POST",
            "community_reports",
            token,
            json=payload,
            prefer="return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to submit community report.")
        r = rows[0]
        return CommunityReportDomain(
            id=UUID(r["id"]),
            group_id=UUID(r["group_id"]),
            user_id=UUID(r["user_id"]),
            household_id=UUID(r["household_id"]) if r.get("household_id") else None,
            category=ReportCategory(r["category"]),
            coarse_locality=r["coarse_locality"],
            description=r["description"],
            status=ReportStatus(r["status"]),
            severity=ReportSeverity(r["severity"]),
            created_at=datetime.fromisoformat(r["created_at"]),
            updated_at=datetime.fromisoformat(r["updated_at"]),
        )

    async def list_reports(
        self,
        user: AuthenticatedUser,
        token: str,
        group_id: UUID,
        status: ReportStatus | None = None,
    ) -> list[CommunityReportDomain]:
        params = {"group_id": f"eq.{group_id}", "order": "created_at.desc"}
        if status:
            params["status"] = f"eq.{status.value}"

        rows = await self._db.request("GET", "community_reports", token, params=params)
        reports = []
        for r in rows or []:
            reports.append(
                CommunityReportDomain(
                    id=UUID(r["id"]),
                    group_id=UUID(r["group_id"]),
                    user_id=UUID(r["user_id"]),
                    household_id=UUID(r["household_id"]) if r.get("household_id") else None,
                    category=ReportCategory(r["category"]),
                    coarse_locality=r["coarse_locality"],
                    description=r["description"],
                    status=ReportStatus(r["status"]),
                    severity=ReportSeverity(r["severity"]),
                    created_at=datetime.fromisoformat(r["created_at"]),
                    updated_at=datetime.fromisoformat(r["updated_at"]),
                )
            )
        return reports

    async def moderate_report(
        self,
        user: AuthenticatedUser,
        token: str,
        report_id: UUID,
        req: ModerateReportRequest,
    ) -> CommunityReportDomain:
        # Check report exists
        rows = await self._db.request(
            "GET",
            "community_reports",
            token,
            params={"id": f"eq.{report_id}"},
        )
        if not rows:
            raise NotFoundError(f"Report {report_id} not found.")
        r = rows[0]
        group_id = UUID(r["group_id"])

        # Check moderator privileges
        membership = await self.get_membership(user, token, group_id)
        if not membership or membership.role not in (CommunityRole.MODERATOR, CommunityRole.ADMIN):
            raise AuthorizationError("Moderator or administrator privileges required to moderate.")

        # Validate status transition
        current_status = r.get("status")
        if current_status not in (ReportStatus.PENDING_REVIEW.value, ReportStatus.FLAGGED.value):
            raise ValidationFailedError(
                f"Report cannot be moderated from its current status '{current_status}'."
            )

        new_status = {
            "approve": ReportStatus.APPROVED.value,
            "reject": ReportStatus.REJECTED.value,
            "flag": ReportStatus.FLAGGED.value,
        }.get(req.action)
        if not new_status:
            raise ValidationFailedError(f"Invalid moderation action: {req.action}")

        now_iso = self._now_iso()

        # Update report status
        updated_rows = await self._db.request(
            "PATCH",
            "community_reports",
            token,
            params={"id": f"eq.{report_id}"},
            json={"status": new_status, "updated_at": now_iso},
            prefer="return=representation",
        )

        # Log moderation event
        event_payload = {
            "report_id": str(report_id),
            "moderator_id": str(user.id),
            "action": req.action,
            "reason": req.reason,
            "created_at": now_iso,
        }
        await self._db.request("POST", "report_moderation_events", token, json=event_payload)

        res = updated_rows[0]
        return CommunityReportDomain(
            id=UUID(res["id"]),
            group_id=UUID(res["group_id"]),
            user_id=UUID(res["user_id"]),
            household_id=UUID(res["household_id"]) if res.get("household_id") else None,
            category=ReportCategory(res["category"]),
            coarse_locality=res["coarse_locality"],
            description=res["description"],
            status=ReportStatus(res["status"]),
            severity=ReportSeverity(res["severity"]),
            created_at=datetime.fromisoformat(res["created_at"]),
            updated_at=datetime.fromisoformat(res["updated_at"]),
        )

    # -------------------------------------------------------------------------
    # Collective Clean Air Initiatives
    # -------------------------------------------------------------------------

    async def list_initiatives(
        self, user: AuthenticatedUser, token: str, group_id: UUID
    ) -> list[CommunityInitiativeDomain]:
        rows = await self._db.request(
            "GET",
            "community_initiatives",
            token,
            params={
                "group_id": f"eq.{group_id}",
                "select": "*,initiative_participation(user_id,status)",
                "order": "target_date.asc",
            },
        )
        initiatives = []
        for r in rows or []:
            participations = r.get("initiative_participation") or []
            pledge_count = len([p for p in participations if p.get("status") == "pledged"])
            user_pledged = any(
                p.get("user_id") == str(user.id) and p.get("status") == "pledged"
                for p in participations
            )
            initiatives.append(
                CommunityInitiativeDomain(
                    id=UUID(r["id"]),
                    group_id=UUID(r["group_id"]),
                    title=r["title"],
                    description=r["description"],
                    target_date=datetime.strptime(r["target_date"], "%Y-%m-%d").date(),
                    status=InitiativeStatus(r["status"]),
                    action_type=InitiativeActionType(r["action_type"]),
                    created_by=UUID(r["created_by"]) if r.get("created_by") else None,
                    created_at=datetime.fromisoformat(r["created_at"]),
                    pledge_count=pledge_count,
                    user_pledged=user_pledged,
                )
            )
        return initiatives

    async def create_initiative(
        self, user: AuthenticatedUser, token: str, req: CreateInitiativeRequest
    ) -> CommunityInitiativeDomain:
        membership = await self.get_membership(user, token, req.group_id)
        if not membership or membership.role not in (CommunityRole.MODERATOR, CommunityRole.ADMIN):
            raise AuthorizationError(
                "Moderator or administrator privileges required to launch initiatives."
            )

        now_iso = self._now_iso()
        init_id = str(uuid4())
        payload = {
            "id": init_id,
            "group_id": str(req.group_id),
            "title": req.title.strip(),
            "description": req.description.strip(),
            "target_date": req.target_date.isoformat(),
            "status": InitiativeStatus.UPCOMING.value,
            "action_type": req.action_type.value,
            "created_by": str(user.id),
            "created_at": now_iso,
        }
        rows = await self._db.request(
            "POST",
            "community_initiatives",
            token,
            json=payload,
            prefer="return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to launch community initiative.")
        r = rows[0]
        return CommunityInitiativeDomain(
            id=UUID(r["id"]),
            group_id=UUID(r["group_id"]),
            title=r["title"],
            description=r["description"],
            target_date=datetime.strptime(r["target_date"], "%Y-%m-%d").date(),
            status=InitiativeStatus(r["status"]),
            action_type=InitiativeActionType(r["action_type"]),
            created_by=UUID(r["created_by"]) if r.get("created_by") else None,
            created_at=datetime.fromisoformat(r["created_at"]),
            pledge_count=0,
            user_pledged=False,
        )

    async def pledge_initiative(
        self, user: AuthenticatedUser, token: str, req: PledgeInitiativeRequest
    ) -> InitiativeParticipationDomain:
        if req.household_id:
            await self._verify_household_membership(user, token, req.household_id)

        # Verify initiative exists and belongs to a community the user has joined
        init_rows = await self._db.request(
            "GET",
            "community_initiatives",
            token,
            params={"id": f"eq.{req.initiative_id}", "select": "id,group_id", "limit": "1"},
        )
        if not init_rows:
            raise NotFoundError(f"Initiative {req.initiative_id} not found.")
        group_id = UUID(init_rows[0]["group_id"])
        membership = await self.get_membership(user, token, group_id)
        if not membership:
            raise AuthorizationError(
                "You must join this community collective before pledging to its initiatives."
            )

        now_iso = self._now_iso()
        payload = {
            "initiative_id": str(req.initiative_id),
            "user_id": str(user.id),
            "household_id": str(req.household_id) if req.household_id else None,
            "status": ParticipationStatus.PLEDGED.value,
            "created_at": now_iso,
        }
        rows = await self._db.request(
            "POST",
            "initiative_participation",
            token,
            json=payload,
            prefer="resolution=merge-duplicates,return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to pledge for initiative.")
        r = rows[0]
        return InitiativeParticipationDomain(
            id=UUID(r["id"]),
            initiative_id=UUID(r["initiative_id"]),
            user_id=UUID(r["user_id"]),
            household_id=UUID(r["household_id"]) if r.get("household_id") else None,
            status=ParticipationStatus(r["status"]),
            created_at=datetime.fromisoformat(r["created_at"]),
        )

    # -------------------------------------------------------------------------
    # Dashboard Aggregation
    # -------------------------------------------------------------------------

    async def get_dashboard_summary(
        self, user: AuthenticatedUser, token: str, group_id: UUID
    ) -> CommunityDashboardSummary:
        group = await self.get_group(user, token, group_id)
        try:
            membership = await self.get_membership(user, token, group_id)
        except Exception:
            membership = None
        user_role = membership.role if membership else None

        try:
            reports = await self.list_reports(user, token, group_id, status=ReportStatus.APPROVED)
        except Exception:
            reports = []

        try:
            initiatives = await self.list_initiatives(user, token, group_id)
        except Exception:
            initiatives = []

        pending_count = 0
        if user_role in (CommunityRole.MODERATOR, CommunityRole.ADMIN):
            try:
                pending_reports = await self.list_reports(
                    user, token, group_id, status=ReportStatus.PENDING_REVIEW
                )
                pending_count = len(pending_reports)
            except Exception:
                pending_count = 0

        return CommunityDashboardSummary(
            group=group,
            current_user_role=user_role,
            member_count=group.member_count,
            pending_reports_count=pending_count,
            recent_approved_reports=reports[:10],
            active_initiatives=initiatives,
        )
