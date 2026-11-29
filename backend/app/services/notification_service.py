"""Smart Notification Engine (Phase 13).

Rules & Safeguards:
1. Strict Quiet Hours: Default 22:00 to 07:00 in household's local timezone (Asia/Kolkata).
   Critical emergency spikes may override ONLY if allow_severe_overrides is true.
2. Anti-Fatigue 4-Hour Cooldown: Suppresses repetitive alerts for identical atmospheric
   conditions within a rolling 4-hour window.
3. Fail-Closed Privacy & Membership Isolation: Only verified household members
   can view inbox alerts and configure alert preferences.
"""

from __future__ import annotations

import logging
from datetime import datetime, time, timedelta
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.notifications.contracts import (
    MinSeverityLevel,
    NotificationChannel,
    NotificationEventDomain,
    NotificationEventType,
    NotificationPreferencesDomain,
    NotificationSeverity,
    UpdateNotificationPreferencesRequest,
)
from app.integrations.supabase_rest import SupabaseRest

logger = logging.getLogger("app.notification_service")


class NotificationService:
    def __init__(self, settings: Settings, db: SupabaseRest) -> None:
        self._settings = settings
        self._db = db

    def _now(self) -> datetime:
        tz = ZoneInfo(self._settings.default_timezone)
        return datetime.now(tz)

    def _now_iso(self) -> str:
        return self._now().isoformat()

    @staticmethod
    def is_in_quiet_hours(current_time: time, start: time, end: time) -> bool:
        """Determines if current_time falls within quiet hours (handles overnight wrap)."""
        if start > end:
            # e.g. 22:00 to 07:00
            return current_time >= start or current_time <= end
        return start <= current_time <= end

    async def get_preferences(
        self, user: AuthenticatedUser, token: str, household_id: UUID
    ) -> NotificationPreferencesDomain:
        rows = await self._db.request(
            "GET",
            "notification_preferences",
            token,
            params={"household_id": f"eq.{household_id}"},
        )
        if not rows:
            # Default preferences
            now = self._now()
            default_row = {
                "household_id": str(household_id),
                "email_enabled": True,
                "in_app_enabled": True,
                "morning_briefing_time": "07:30:00",
                "evening_briefing_time": "19:30:00",
                "quiet_hours_start": "22:00:00",
                "quiet_hours_end": "07:00:00",
                "allow_severe_overrides": True,
                "min_severity_level": "poor",
                "updated_at": now.isoformat(),
            }
            inserted = await self._db.request(
                "POST",
                "notification_preferences",
                token,
                json=default_row,
                prefer="resolution=merge-duplicates,return=representation",
            )
            r = inserted[0] if inserted else default_row
        else:
            r = rows[0]

        return NotificationPreferencesDomain(
            household_id=UUID(str(r["household_id"])),
            email_enabled=bool(r["email_enabled"]),
            in_app_enabled=bool(r["in_app_enabled"]),
            morning_briefing_time=time.fromisoformat(str(r["morning_briefing_time"])),
            evening_briefing_time=time.fromisoformat(str(r["evening_briefing_time"])),
            quiet_hours_start=time.fromisoformat(str(r["quiet_hours_start"])),
            quiet_hours_end=time.fromisoformat(str(r["quiet_hours_end"])),
            allow_severe_overrides=bool(r["allow_severe_overrides"]),
            min_severity_level=MinSeverityLevel(str(r["min_severity_level"])),
            updated_at=datetime.fromisoformat(str(r["updated_at"])),
        )

    async def update_preferences(
        self,
        user: AuthenticatedUser,
        token: str,
        household_id: UUID,
        req: UpdateNotificationPreferencesRequest,
    ) -> NotificationPreferencesDomain:
        # Fetch current or initialize
        await self.get_preferences(user, token, household_id)

        patch_data: dict[str, Any] = {"updated_at": self._now_iso()}
        if req.email_enabled is not None:
            patch_data["email_enabled"] = req.email_enabled
        if req.in_app_enabled is not None:
            patch_data["in_app_enabled"] = req.in_app_enabled
        if req.morning_briefing_time is not None:
            patch_data["morning_briefing_time"] = req.morning_briefing_time.isoformat()
        if req.evening_briefing_time is not None:
            patch_data["evening_briefing_time"] = req.evening_briefing_time.isoformat()
        if req.quiet_hours_start is not None:
            patch_data["quiet_hours_start"] = req.quiet_hours_start.isoformat()
        if req.quiet_hours_end is not None:
            patch_data["quiet_hours_end"] = req.quiet_hours_end.isoformat()
        if req.allow_severe_overrides is not None:
            patch_data["allow_severe_overrides"] = req.allow_severe_overrides
        if req.min_severity_level is not None:
            patch_data["min_severity_level"] = req.min_severity_level.value

        rows = await self._db.request(
            "PATCH",
            "notification_preferences",
            token,
            params={"household_id": f"eq.{household_id}"},
            json=patch_data,
            prefer="return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to update notification preferences.")
        r = rows[0]
        return NotificationPreferencesDomain(
            household_id=UUID(str(r["household_id"])),
            email_enabled=bool(r["email_enabled"]),
            in_app_enabled=bool(r["in_app_enabled"]),
            morning_briefing_time=time.fromisoformat(str(r["morning_briefing_time"])),
            evening_briefing_time=time.fromisoformat(str(r["evening_briefing_time"])),
            quiet_hours_start=time.fromisoformat(str(r["quiet_hours_start"])),
            quiet_hours_end=time.fromisoformat(str(r["quiet_hours_end"])),
            allow_severe_overrides=bool(r["allow_severe_overrides"]),
            min_severity_level=MinSeverityLevel(str(r["min_severity_level"])),
            updated_at=datetime.fromisoformat(str(r["updated_at"])),
        )

    async def evaluate_and_dispatch(
        self,
        token: str,
        household_id: UUID,
        event_type: NotificationEventType,
        title: str,
        body: str,
        severity: NotificationSeverity = NotificationSeverity.INFO,
        user_id: UUID | None = None,
    ) -> NotificationEventDomain | None:
        """Evaluate quiet hours, deduplication cooldown, and dispatch to inbox."""
        now = self._now()

        # Fetch preferences using system/token
        prefs_rows = await self._db.request(
            "GET",
            "notification_preferences",
            token,
            params={"household_id": f"eq.{household_id}"},
        )
        if prefs_rows:
            r = prefs_rows[0]

            # 1. Check if in-app notifications are enabled in preferences
            if not bool(r.get("in_app_enabled", True)):
                logger.info(
                    "In-app notifications disabled by user preferences for household %s.",
                    household_id,
                )
                return None

            # 2. Check minimum severity threshold
            pref_min_sev = str(r.get("min_severity_level", "moderate")).lower()
            severity_order = {
                NotificationSeverity.INFO: 0,
                NotificationSeverity.WARNING: 1,
                NotificationSeverity.CRITICAL: 2,
            }
            min_order = {
                "moderate": 0,
                "poor": 1,
                "severe": 2,
            }.get(pref_min_sev, 0)
            if severity_order.get(severity, 0) < min_order:
                logger.info(
                    "Notification %s suppressed by min_severity_level (%s) threshold.",
                    event_type,
                    pref_min_sev,
                )
                return None

            # 3. Check quiet hours suppression
            start = time.fromisoformat(r["quiet_hours_start"])
            end = time.fromisoformat(r["quiet_hours_end"])
            allow_override = bool(r.get("allow_severe_overrides", True))
            in_quiet = self.is_in_quiet_hours(now.time(), start, end)

            if in_quiet and not (severity == NotificationSeverity.CRITICAL and allow_override):
                logger.info(
                    "Notification %s for household %s suppressed by quiet hours.",
                    event_type,
                    household_id,
                )
                return None

        # Anti-fatigue cooldown (default 4 hours, configurable)
        cooldown_hours = getattr(self._settings, "notification_cooldown_hours", 4)
        cooldown_cutoff = (now - timedelta(hours=cooldown_hours)).isoformat()
        recent = await self._db.request(
            "GET",
            "notification_events",
            token,
            params={
                "household_id": f"eq.{household_id}",
                "event_type": f"eq.{event_type.value}",
                "created_at": f"gte.{cooldown_cutoff}",
                "limit": "1",
            },
        )
        if recent:
            logger.info(
                "Notification %s for household %s suppressed by 4h anti-fatigue cooldown.",
                event_type,
                household_id,
            )
            return None

        event_id = str(uuid4())
        payload = {
            "id": event_id,
            "household_id": str(household_id),
            "user_id": str(user_id) if user_id else None,
            "channel": NotificationChannel.IN_APP.value,
            "event_type": event_type.value,
            "title": title,
            "body": body,
            "severity": severity.value,
            "read": False,
            "created_at": now.isoformat(),
        }
        rows = await self._db.request(
            "POST",
            "notification_events",
            token,
            json=payload,
            prefer="return=representation",
        )
        if not rows:
            return None
        res = rows[0]
        return NotificationEventDomain(
            id=UUID(res["id"]),
            household_id=UUID(res["household_id"]),
            user_id=UUID(res["user_id"]) if res.get("user_id") else None,
            channel=NotificationChannel(res["channel"]),
            event_type=NotificationEventType(res["event_type"]),
            title=res["title"],
            body=res["body"],
            severity=NotificationSeverity(res["severity"]),
            read=res["read"],
            created_at=datetime.fromisoformat(res["created_at"]),
        )

    async def list_inbox(
        self,
        user: AuthenticatedUser,
        token: str,
        household_id: UUID,
        unread_only: bool = False,
        limit: int = 50,
    ) -> list[NotificationEventDomain]:
        params = {
            "household_id": f"eq.{household_id}",
            "order": "created_at.desc",
            "limit": str(limit),
        }
        if unread_only:
            params["read"] = "is.false"

        rows = await self._db.request("GET", "notification_events", token, params=params)
        events = []
        for r in rows or []:
            events.append(
                NotificationEventDomain(
                    id=UUID(r["id"]),
                    household_id=UUID(r["household_id"]),
                    user_id=UUID(r["user_id"]) if r.get("user_id") else None,
                    channel=NotificationChannel(r["channel"]),
                    event_type=NotificationEventType(r["event_type"]),
                    title=r["title"],
                    body=r["body"],
                    severity=NotificationSeverity(r["severity"]),
                    read=r["read"],
                    created_at=datetime.fromisoformat(r["created_at"]),
                )
            )
        return events

    async def mark_as_read(
        self, user: AuthenticatedUser, token: str, event_id: UUID
    ) -> NotificationEventDomain:
        rows = await self._db.request(
            "PATCH",
            "notification_events",
            token,
            params={"id": f"eq.{event_id}"},
            json={"read": True},
            prefer="return=representation",
        )
        if not rows:
            raise NotFoundError(f"Notification event {event_id} not found.")
        r = rows[0]
        return NotificationEventDomain(
            id=UUID(r["id"]),
            household_id=UUID(r["household_id"]),
            user_id=UUID(r["user_id"]) if r.get("user_id") else None,
            channel=NotificationChannel(r["channel"]),
            event_type=NotificationEventType(r["event_type"]),
            title=r["title"],
            body=r["body"],
            severity=NotificationSeverity(r["severity"]),
            read=r["read"],
            created_at=datetime.fromisoformat(r["created_at"]),
        )

    async def mark_all_read(self, user: AuthenticatedUser, token: str, household_id: UUID) -> int:
        rows = await self._db.request(
            "PATCH",
            "notification_events",
            token,
            params={"household_id": f"eq.{household_id}", "read": "is.false"},
            json={"read": True},
            prefer="return=representation",
        )
        return len(rows or [])
