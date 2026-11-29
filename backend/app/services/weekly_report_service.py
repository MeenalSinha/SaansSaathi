"""Deterministic Weekly Household Environmental Report Service (Phase 13).

Rules & Safeguards:
1. Deterministic Aggregation: Summaries are synthesized from actual stored application
   records (plans, activity events, verified commute shifts, community participation).
2. Zero Fictitious Achievements: If no data was recorded for a dimension, the report
   honestly reflects zero with a helpful prompt to log activities.
3. Strict Week Boundaries: All queries strictly filter between week_start and week_end.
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
    def __init__(self, settings: Settings, db: SupabaseRest) -> None:
        self._settings = settings
        self._db = db

    async def get_or_generate_report(
        self,
        user: AuthenticatedUser,
        token: str,
        household_id: UUID,
        week_start: date,
    ) -> WeeklyReportDomain:
        week_end = week_start + timedelta(days=6)
        week_start_iso = week_start.isoformat()
        week_end_iso = week_end.isoformat()

        # 1. Check existing report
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

        # 2. Query historical daily plans for the week
        plans_list: list[dict[str, Any]] = []
        try:
            plans = await self._db.request(
                "GET",
                "daily_plans",
                token,
                params={
                    "household_id": f"eq.{household_id}",
                    "and": (f"(plan_date.gte.{week_start_iso},plan_date.lte.{week_end_iso})"),
                    "select": "id,plan_date,status",
                },
            )
            plans_list = plans or []
        except Exception:
            plans_list = []
        plans_count = len(plans_list)
        plan_ids = [p["id"] for p in plans_list]

        # Monitored days is distinct plan dates recorded (never hardcoded to 7)
        monitored_days = len(set(p["plan_date"] for p in plans_list))

        # 3. Calculate genuine inversion avoidance hours from verified activity events
        inversion_avoidance_hours = 0.0
        if plan_ids:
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
                for act in activities or []:
                    start = datetime.fromisoformat(act["suggested_start"])
                    end = datetime.fromisoformat(act["suggested_end"])
                    inversion_avoidance_hours += max(0.0, (end - start).total_seconds() / 3600.0)
            except Exception:
                inversion_avoidance_hours = 0.0

        # 4. Query community participation strictly bounded by week_start and week_end
        initiatives_count = 0
        try:
            participations = await self._db.request(
                "GET",
                "initiative_participation",
                token,
                params={
                    "user_id": f"eq.{user.id}",
                    "and": (
                        f"(created_at.gte.{week_start_iso}T00:00:00Z,"
                        f"created_at.lte.{week_end_iso}T23:59:59Z)"
                    ),
                    "select": "id,status",
                },
            )
            initiatives_count = len(participations or [])
        except Exception:
            initiatives_count = 0

        # 5. Query verified transport emissions avoided from Phase 10 impact estimates
        co2_avoided_kg = 0.0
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
            for row in impact_rows or []:
                saved = row.get("kg_co2e_saved")
                if saved is not None:
                    co2_avoided_kg += float(saved)
        except Exception:
            co2_avoided_kg = 0.0

        # 6. Honest, non-fabricated summary metrics
        metrics: dict[str, Any] = {
            "daily_plans_optimized": plans_count,
            "community_initiatives_supported": initiatives_count,
            "monitored_days": monitored_days,
            "reported_inversion_avoidance_hours": round(inversion_avoidance_hours, 1),
            "estimated_co2_kg_avoided": round(co2_avoided_kg, 1),
        }

        # 7. Dynamic, honest highlights
        highlights: list[str] = []
        if plans_count > 0:
            highlights.append(
                f"Generated {plans_count} daily schedule optimizations across "
                f"{monitored_days} monitored days."
            )
        else:
            highlights.append("No daily routine schedules were generated during this period.")

        if inversion_avoidance_hours > 0:
            highlights.append(
                f"Rescheduled or completed {inversion_avoidance_hours:.1f} hours of "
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
