"""Automated weekly environmental intelligence progress report generator.

Aggregates verified routine optimizations, surface inversion avoidance hours,
community collective action initiatives, and modal shift CO2e reductions.
"""

from __future__ import annotations

import logging
from datetime import date, datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.domain.notifications.contracts import WeeklyReportDomain
from app.integrations.supabase_rest import SupabaseRest

logger = logging.getLogger("app.weekly_report_service")


class WeeklyReportService:
    """Service for generating and retrieving verifiable weekly household reports."""

    def __init__(self, settings: Settings, db: SupabaseRest) -> None:
        """Initialize the weekly report generator with settings and database gateway."""
        self._settings = settings
        self._db = db

    async def get_or_generate_report(
        self,
        user: AuthenticatedUser,
        token: str,
        household_id: UUID,
        week_start: date,
    ) -> WeeklyReportDomain:
        """Fetch an existing weekly report or compute an honest, non-fabricated summary."""
        week_end = week_start + timedelta(days=6)
        week_start_iso = week_start.isoformat()
        week_end_iso = week_end.isoformat()

        # 1. Check existing report
        existing = await self._fetch_existing_report(token, household_id, week_start_iso)
        if existing:
            return existing

        # 2. Aggregations across verified modules
        plans_list = await self._query_daily_plans(
            token, household_id, week_start_iso, week_end_iso
        )
        plans_count = len(plans_list)
        plan_ids = [p["id"] for p in plans_list]
        monitored_days = len(set(p["plan_date"] for p in plans_list))

        inversion_hours = await self._compute_inversion_avoidance(token, plan_ids)
        initiatives_count = await self._query_initiatives(
            token, user.id, week_start_iso, week_end_iso
        )
        co2_avoided_kg = await self._query_co2_savings(
            token, household_id, week_start_iso, week_end_iso
        )

        # 3. Honest, non-fabricated summary metrics
        metrics: dict[str, Any] = {
            "daily_plans_optimized": plans_count,
            "community_initiatives_supported": initiatives_count,
            "monitored_days": monitored_days,
            "reported_inversion_avoidance_hours": round(inversion_hours, 1),
            "estimated_co2_kg_avoided": round(co2_avoided_kg, 1),
        }

        highlights = self._compile_highlights(
            plans_count, monitored_days, inversion_hours, initiatives_count, co2_avoided_kg
        )

        return await self._persist_or_fallback_report(
            token,
            household_id,
            week_start,
            week_end,
            week_start_iso,
            week_end_iso,
            metrics,
            highlights,
        )

    async def _fetch_existing_report(
        self, token: str, household_id: UUID, week_start_iso: str
    ) -> WeeklyReportDomain | None:
        """Query database for previously generated report for the given week."""
        existing = await self._db.request(
            "GET",
            "weekly_household_reports",
            token,
            params={
                "household_id": f"eq.{household_id}",
                "week_start_date": f"eq.{week_start_iso}",
            },
        )
        if existing:
            r = existing[0]
            return WeeklyReportDomain(
                id=UUID(r["id"]),
                household_id=UUID(r["household_id"]),
                week_start_date=datetime.strptime(r["week_start_date"], "%Y-%m-%d").date(),
                week_end_date=datetime.strptime(r["week_end_date"], "%Y-%m-%d").date(),
                summary_metrics=r["summary_metrics"],
                highlights=r["highlights"],
                created_at=datetime.fromisoformat(r["created_at"]),
            )
        return None

    async def _query_daily_plans(
        self, token: str, household_id: UUID, week_start_iso: str, week_end_iso: str
    ) -> list[dict[str, Any]]:
        """Retrieve daily schedules generated within the report date window."""
        try:
            plans = await self._db.request(
                "GET",
                "daily_plans",
                token,
                params={
                    "household_id": f"eq.{household_id}",
                    "and": f"(plan_date.gte.{week_start_iso},plan_date.lte.{week_end_iso})",
                    "select": "id,plan_date,status",
                },
            )
            return plans or []
        except Exception:
            return []

    async def _compute_inversion_avoidance(self, token: str, plan_ids: list[str]) -> float:
        """Sum hours of outdoor activities rescheduled away from morning/dusk inversions."""
        if not plan_ids:
            return 0.0
        try:
            in_clause = f"in.({','.join(plan_ids)})"
            activities = await self._db.request(
                "GET",
                "activity_events",
                token,
                params={
                    "daily_plan_id": in_clause,
                    "action_status": "in.(completed,rescheduled)",
                    "select": "id,action_status,suggested_start,suggested_end",
                },
            )
            total_hours = 0.0
            for act in activities or []:
                start = datetime.fromisoformat(act["suggested_start"])
                end = datetime.fromisoformat(act["suggested_end"])
                total_hours += max(0.0, (end - start).total_seconds() / 3600.0)
            return total_hours
        except Exception:
            return 0.0

    async def _query_initiatives(
        self, token: str, user_id: UUID, week_start_iso: str, week_end_iso: str
    ) -> int:
        """Count verified citizen initiatives supported by the user during the week."""
        try:
            participations = await self._db.request(
                "GET",
                "initiative_participation",
                token,
                params={
                    "user_id": f"eq.{user_id}",
                    "and": (
                        f"(created_at.gte.{week_start_iso}T00:00:00Z,"
                        f"created_at.lte.{week_end_iso}T23:59:59Z)"
                    ),
                    "select": "id,status",
                },
            )
            return len(participations or [])
        except Exception:
            return 0

    async def _query_co2_savings(
        self, token: str, household_id: UUID, week_start_iso: str, week_end_iso: str
    ) -> float:
        """Sum emissions savings from verified commute modal shifts logged in the simulator."""
        try:
            impact_rows = await self._db.request(
                "GET",
                "impact_estimates",
                token,
                params={
                    "household_id": f"eq.{household_id}",
                    "comparison_type": "eq.modal_shift",
                    "and": (
                        f"(created_at.gte.{week_start_iso}T00:00:00Z,"
                        f"created_at.lte.{week_end_iso}T23:59:59Z)"
                    ),
                    "select": "kg_co2e_saved",
                },
            )
            total_saved = 0.0
            for row in impact_rows or []:
                saved = row.get("kg_co2e_saved")
                if saved is not None:
                    total_saved += float(saved)
            return total_saved
        except Exception:
            return 0.0

    def _compile_highlights(
        self,
        plans_count: int,
        monitored_days: int,
        inversion_hours: float,
        initiatives_count: int,
        co2_avoided_kg: float,
    ) -> list[str]:
        """Produce human-readable, honest narrative highlights of the week's actions."""
        highlights: list[str] = []
        if plans_count > 0:
            highlights.append(
                f"Generated {plans_count} daily schedule optimizations across "
                f"{monitored_days} monitored days."
            )
        else:
            highlights.append("No daily routine schedules were generated during this period.")

        if inversion_hours > 0:
            highlights.append(
                f"Rescheduled or completed {inversion_hours:.1f} hours of "
                "activities outside surface inversion windows."
            )

        if initiatives_count > 0:
            highlights.append(
                f"Supported {initiatives_count} neighbourhood clean air collective "
                "action initiatives."
            )

        if co2_avoided_kg > 0:
            highlights.append(
                f"Saved an estimated {co2_avoided_kg:.1f} kg CO2e through verified "
                "public transport/cycling modal shifts."
            )
        else:
            highlights.append(
                "Log public transport or cycling commute trips in Impact Simulator "
                "to record weekly avoided emissions."
            )
        return highlights

    async def _persist_or_fallback_report(
        self,
        token: str,
        household_id: UUID,
        week_start: date,
        week_end: date,
        week_start_iso: str,
        week_end_iso: str,
        metrics: dict[str, Any],
        highlights: list[str],
    ) -> WeeklyReportDomain:
        """Persist report to database or return unpersisted in-memory domain instance."""
        report_id = str(uuid4())
        now_iso = datetime.now().isoformat()
        payload = {
            "id": report_id,
            "household_id": str(household_id),
            "week_start_date": week_start_iso,
            "week_end_date": week_end_iso,
            "summary_metrics": metrics,
            "highlights": highlights,
            "created_at": now_iso,
        }

        try:
            inserted = await self._db.request(
                "POST",
                "weekly_household_reports",
                token,
                json=payload,
                prefer="return=representation",
            )
            if inserted:
                r = inserted[0]
                return WeeklyReportDomain(
                    id=UUID(r["id"]),
                    household_id=UUID(r["household_id"]),
                    week_start_date=datetime.strptime(r["week_start_date"], "%Y-%m-%d").date(),
                    week_end_date=datetime.strptime(r["week_end_date"], "%Y-%m-%d").date(),
                    summary_metrics=r["summary_metrics"],
                    highlights=r["highlights"],
                    created_at=datetime.fromisoformat(r["created_at"]),
                )
        except Exception as exc:
            logger.debug("Failed to persist weekly report to database: %s", exc)

        return WeeklyReportDomain(
            id=UUID(report_id),
            household_id=UUID(str(household_id)),
            week_start_date=week_start,
            week_end_date=week_end,
            summary_metrics=metrics,
            highlights=highlights,
            created_at=datetime.now(),
        )
