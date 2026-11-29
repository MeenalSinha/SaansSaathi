"""Daily Routine Planner service: schedules activities against diurnal air quality fluctuations."""

from __future__ import annotations

import hashlib
import json
import logging
from datetime import date, datetime, time, timedelta
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.environmental.enums import Pollutant
from app.domain.planner.contracts import (
    ActionStatus,
    ActivityItemDomain,
    ActivityType,
    DailyPlanDomain,
    PlanStatus,
    UpdateActivityStatusRequest,
)
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository
from app.services.aqi_calculator import calculate_sub_index
from app.services.decision_engine import DecisionEngine
from app.services.environmental_service import EnvironmentalService
from app.services.households import HouseholdService

logger = logging.getLogger("app.daily_planner")


class DailyPlannerService:
    """Service providing 24-hour diurnal schedule optimization avoiding pollution peaks."""

    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_service: HouseholdService,
        household_repo: HouseholdRepository,
        env_service: EnvironmentalService,
        decision_engine: DecisionEngine,
    ) -> None:
        """Initialize the daily routine schedule optimization service."""
        self._settings = settings
        self._db = db
        self._household_service = household_service
        self._household_repo = household_repo
        self._env_service = env_service
        self._decision_engine = decision_engine

    def _get_pm25_category(self, concentration: float) -> str:
        sub = calculate_sub_index(Pollutant.PM2_5, concentration)
        return sub.category_display if sub else "Moderate"

    async def _resolve_household_id(
        self, user: AuthenticatedUser, token: str, explicit_id: str | None = None
    ) -> UUID:
        if explicit_id:
            try:
                hh_uuid = UUID(explicit_id)
            except ValueError as exc:
                raise ValidationFailedError("Invalid household ID format.") from exc
            hh = await self._household_repo.get_row(token, hh_uuid)
            if not hh:
                raise NotFoundError("Household not found or access denied.")
            return hh_uuid

        rows = await self._household_repo.list_rows(token)
        if not rows:
            raise NotFoundError("No household profile found for authenticated user.")
        return UUID(str(rows[0]["id"]))

    async def generate_plan(
        self,
        user: AuthenticatedUser,
        token: str,
        plan_date: date | None = None,
        explicit_household_id: str | None = None,
    ) -> DailyPlanDomain:
        household_id = await self._resolve_household_id(user, token, explicit_household_id)
        hh_profile = await self._household_service.get_household(user, household_id)

        tz = ZoneInfo(hh_profile.timezone or self._settings.default_timezone)
        target_date = plan_date or datetime.now(tz).date()

        # Extract coordinates
        lat: float = self._settings.default_latitude
        lon: float = self._settings.default_longitude
        if (
            hh_profile.location
            and hh_profile.location.latitude_rounded is not None
            and hh_profile.location.longitude_rounded is not None
        ):
            lat = hh_profile.location.latitude_rounded
            lon = hh_profile.location.longitude_rounded

        # Fetch environmental forecast
        forecast_points, _ = await self._env_service.get_forecast(lat, lon)

        # Map hour to PM2.5 forecast for target_date
        hourly_pm25: dict[int, float] = {}
        for pt in forecast_points:
            if (
                pt.valid_at.astimezone(tz).date() == target_date
                and pt.pollutant == Pollutant.PM2_5
                and pt.value is not None
            ):
                hourly_pm25[pt.valid_at.astimezone(tz).hour] = pt.value

        # Calculate diurnal peak and minimum exposure windows
        min_hour = 13  # typical afternoon default
        if hourly_pm25:
            min_hour = min(hourly_pm25.keys(), key=lambda h: hourly_pm25[h])

        plan_id = str(uuid4())
        activities: list[ActivityItemDomain] = []
        now_dt = datetime.now(tz)

        prefs = hh_profile.activity_preferences

        # 1. Morning Exercise Evaluation
        if prefs and prefs.morning_exercise:
            orig_h = 7
            orig_pm25 = hourly_pm25.get(orig_h, 180.0)
            suggested_h = 11 if hourly_pm25.get(11, orig_pm25) < orig_pm25 else 10
            sugg_pm25 = hourly_pm25.get(suggested_h, orig_pm25)

            start_dt = datetime.combine(target_date, time(suggested_h, 0), tzinfo=tz)
            end_dt = start_dt + timedelta(minutes=45)
            orig_dt = datetime.combine(target_date, time(orig_h, 0), tzinfo=tz)

            reduction_pct = round(max(0.0, (orig_pm25 - sugg_pm25) / orig_pm25 * 100))
            reason = (
                f"Morning winter temperature inversion traps pollutants at ground level "
                f"(projected PM2.5 ~{orig_pm25:.0f} µg/m³ at {orig_h}:00). "
                f"Shifting to {suggested_h}:00 or exercising indoors reduces "
                f"particulate exposure by ~{reduction_pct}%."
            )

            activities.append(
                ActivityItemDomain(
                    id=str(uuid4()),
                    daily_plan_id=plan_id,
                    activity_type=ActivityType.morning_exercise,
                    title="Morning Workout / Walk (Shifted)",
                    description=(
                        "Rescheduled or indoor workout to avoid peak winter inversion smog."
                    ),
                    original_time=orig_dt,
                    suggested_start=start_dt,
                    suggested_end=end_dt,
                    forecast_pm25=round(sugg_pm25, 1),
                    forecast_aqi_category=self._get_pm25_category(sugg_pm25),
                    reason=reason,
                    action_status=ActionStatus.recommended,
                    rule_id="RULE_OA_001_v1",
                    created_at=now_dt,
                    updated_at=now_dt,
                )
            )

        # 2. Work / School Commute
        if prefs and (prefs.work_commute or prefs.school_commute):
            commute_h = 8
            comm_pm25 = hourly_pm25.get(commute_h, 220.0)
            comm_start = datetime.combine(target_date, time(commute_h, 30), tzinfo=tz)
            comm_end = comm_start + timedelta(minutes=45)

            activities.append(
                ActivityItemDomain(
                    id=str(uuid4()),
                    daily_plan_id=plan_id,
                    activity_type=ActivityType.work_commute
                    if prefs.work_commute
                    else ActivityType.school_commute,
                    title="Protected Morning Commute",
                    description=(
                        "Wear certified BIS IS 9473 N95/FFP2 respirator; keep vehicle ventilation "
                        "in recirculation mode."
                    ),
                    original_time=comm_start,
                    suggested_start=comm_start,
                    suggested_end=comm_end,
                    forecast_pm25=round(comm_pm25, 1),
                    forecast_aqi_category=self._get_pm25_category(comm_pm25),
                    reason=(
                        f"Morning commute encounters peak traffic emissions and inversion pooling "
                        f"(PM2.5 ~{comm_pm25:.0f} µg/m³). Avoid two-wheelers/auto-rickshaws when "
                        f"feasible; use Delhi Metro or sealed car with internal air recirculation."
                    ),
                    action_status=ActionStatus.recommended,
                    rule_id="RULE_HP_001_v1",
                    created_at=now_dt,
                    updated_at=now_dt,
                )
            )

        # 3. Midday Ventilation Pulse
        vent_h = min_hour if 11 <= min_hour <= 15 else 13
        vent_pm25 = hourly_pm25.get(vent_h, 85.0)
        vent_start = datetime.combine(target_date, time(vent_h, 0), tzinfo=tz)
        vent_end = vent_start + timedelta(minutes=20)

        activities.append(
            ActivityItemDomain(
                id=str(uuid4()),
                daily_plan_id=plan_id,
                activity_type=ActivityType.ventilation,
                title="Midday Window Flush & Fresh Air Pulse",
                description=(
                    "Brief 15-20 minute cross-ventilation during peak solar boundary-layer mixing."
                ),
                original_time=None,
                suggested_start=vent_start,
                suggested_end=vent_end,
                forecast_pm25=round(vent_pm25, 1),
                forecast_aqi_category=self._get_pm25_category(vent_pm25),
                reason=(
                    f"Midday solar convection breaks the surface inversion layer, reaching the "
                    f"diurnal minimum for ambient particulate concentration (~{vent_pm25:.0f} "
                    f"µg/m³). Briefly flush indoor stale air and CO2, then reseal and operate "
                    f"HEPA purifiers."
                ),
                action_status=ActionStatus.recommended,
                rule_id="RULE_VT_001_v1",
                created_at=now_dt,
                updated_at=now_dt,
            )
        )

        # 4. Grocery & Outdoor Errands
        if prefs and prefs.grocery_trips:
            groc_h = 14 if vent_h != 14 else 15
            groc_pm25 = hourly_pm25.get(groc_h, 95.0)
            groc_start = datetime.combine(target_date, time(groc_h, 30), tzinfo=tz)
            groc_end = groc_start + timedelta(minutes=45)

            activities.append(
                ActivityItemDomain(
                    id=str(uuid4()),
                    daily_plan_id=plan_id,
                    activity_type=ActivityType.grocery_trips,
                    title="Consolidated Afternoon Errands",
                    description="Run local errands during lower ambient pollution hours.",
                    original_time=datetime.combine(target_date, time(19, 0), tzinfo=tz),
                    suggested_start=groc_start,
                    suggested_end=groc_end,
                    forecast_pm25=round(groc_pm25, 1),
                    forecast_aqi_category=self._get_pm25_category(groc_pm25),
                    reason=(
                        f"Late evening outdoor trips expose residents to rapid dusk cooling and "
                        f"smoke entrapment. Mid-afternoon outdoor air (~{groc_pm25:.0f} µg/m³) "
                        f"is significantly cleaner than post-sunset air."
                    ),
                    action_status=ActionStatus.recommended,
                    rule_id="RULE_OA_001_v1",
                    created_at=now_dt,
                    updated_at=now_dt,
                )
            )

        # 5. Evening Exercise
        if prefs and prefs.evening_exercise:
            eve_pm25 = hourly_pm25.get(19, 210.0)
            eve_start = datetime.combine(target_date, time(19, 0), tzinfo=tz)
            eve_end = eve_start + timedelta(minutes=45)

            activities.append(
                ActivityItemDomain(
                    id=str(uuid4()),
                    daily_plan_id=plan_id,
                    activity_type=ActivityType.evening_exercise,
                    title="Indoor Evening Activity",
                    description="Move evening workouts indoors with an active air purifier.",
                    original_time=eve_start,
                    suggested_start=eve_start,
                    suggested_end=eve_end,
                    forecast_pm25=round(eve_pm25, 1),
                    forecast_aqi_category=self._get_pm25_category(eve_pm25),
                    reason=(
                        f"Post-sunset temperature inversion causes particulate concentration to "
                        f"spike (~{eve_pm25:.0f} µg/m³). Outdoor cardiovascular exertion is "
                        f"strictly discouraged."
                    ),
                    action_status=ActionStatus.recommended,
                    rule_id="RULE_OA_001_v1",
                    created_at=now_dt,
                    updated_at=now_dt,
                )
            )

        # Context Hash
        hash_payload = {
            "household_id": str(household_id),
            "date": str(target_date),
            "hourly_pm25": {str(k): round(v, 1) for k, v in sorted(hourly_pm25.items())},
            "activity_types": [a.activity_type.value for a in activities],
        }
        context_hash = hashlib.sha256(
            json.dumps(hash_payload, sort_keys=True).encode("utf-8")
        ).hexdigest()

        # Summary
        summary = (
            f"Daily routine tailored for {target_date.strftime('%A, %b %d')}. "
            f"Diurnal particulate forecasts indicate high morning/evening inversion smog. "
            f"{len(activities)} proactive timing and protective adjustments scheduled."
        )

        # Persist: Supersede any active plan for this household & date
        try:
            await self._db.request(
                "PATCH",
                "daily_plans",
                token,
                params={
                    "household_id": f"eq.{household_id}",
                    "plan_date": f"eq.{target_date}",
                    "status": "eq.active",
                },
                json={"status": "superseded", "updated_at": now_dt.isoformat()},
            )

            # Insert new daily plan
            plan_record = {
                "id": plan_id,
                "household_id": str(household_id),
                "plan_date": str(target_date),
                "status": "active",
                "input_context_hash": context_hash,
                "summary": summary,
                "forecast_snapshot": {
                    "generated_at": now_dt.isoformat(),
                    "hourly_pm25": hourly_pm25,
                },
                "created_at": now_dt.isoformat(),
                "updated_at": now_dt.isoformat(),
            }
            await self._db.request("POST", "daily_plans", token, json=plan_record)

            # Insert activity events
            activity_records = [
                {
                    "id": a.id,
                    "daily_plan_id": plan_id,
                    "activity_type": a.activity_type.value,
                    "title": a.title,
                    "description": a.description,
                    "original_time": a.original_time.isoformat() if a.original_time else None,
                    "suggested_start": a.suggested_start.isoformat(),
                    "suggested_end": a.suggested_end.isoformat(),
                    "forecast_pm25": a.forecast_pm25,
                    "forecast_aqi_category": a.forecast_aqi_category,
                    "reason": a.reason,
                    "action_status": a.action_status.value,
                    "rule_id": a.rule_id,
                    "created_at": a.created_at.isoformat(),
                    "updated_at": a.updated_at.isoformat(),
                }
                for a in activities
            ]
            if activity_records:
                await self._db.request("POST", "activity_events", token, json=activity_records)
        except Exception as exc:
            logger.error(
                "Database persistence of daily plan failed: %s",
                exc,
            )
            raise

        return DailyPlanDomain(
            id=plan_id,
            household_id=str(household_id),
            plan_date=target_date,
            status=PlanStatus.active,
            summary=summary,
            activities=activities,
            forecast_snapshot={"hourly_pm25": hourly_pm25},
            input_context_hash=context_hash,
            created_at=now_dt,
            updated_at=now_dt,
        )

    async def get_plan(
        self,
        user: AuthenticatedUser,
        token: str,
        plan_date: date | None = None,
        explicit_household_id: str | None = None,
    ) -> DailyPlanDomain:
        household_id = await self._resolve_household_id(user, token, explicit_household_id)
        tz = ZoneInfo(self._settings.default_timezone)
        target_date = plan_date or datetime.now(tz).date()

        rows = await self._db.request(
            "GET",
            "daily_plans",
            token,
            params={
                "household_id": f"eq.{household_id}",
                "plan_date": f"eq.{target_date}",
                "status": "eq.active",
                "select": "*,activity_events(*)",
                "limit": "1",
            },
        )
        if not rows:
            # If no stored plan for today, dynamically generate one
            return await self.generate_plan(user, token, target_date, str(household_id))

        row = rows[0]
        act_rows = row.get("activity_events", [])
        act_rows.sort(key=lambda r: r.get("suggested_start", ""))

        activities = [
            ActivityItemDomain(
                id=a["id"],
                daily_plan_id=a["daily_plan_id"],
                activity_type=ActivityType(a["activity_type"]),
                title=a["title"],
                description=a["description"],
                original_time=datetime.fromisoformat(a["original_time"])
                if a.get("original_time")
                else None,
                suggested_start=datetime.fromisoformat(a["suggested_start"]),
                suggested_end=datetime.fromisoformat(a["suggested_end"]),
                forecast_pm25=float(a["forecast_pm25"])
                if a.get("forecast_pm25") is not None
                else None,
                forecast_aqi_category=a.get("forecast_aqi_category"),
                reason=a["reason"],
                action_status=ActionStatus(a["action_status"]),
                rule_id=a.get("rule_id"),
                created_at=datetime.fromisoformat(a["created_at"]),
                updated_at=datetime.fromisoformat(a["updated_at"]),
            )
            for a in act_rows
        ]

        return DailyPlanDomain(
            id=row["id"],
            household_id=row["household_id"],
            plan_date=date.fromisoformat(row["plan_date"]),
            status=PlanStatus(row["status"]),
            summary=row["summary"],
            activities=activities,
            forecast_snapshot=row.get("forecast_snapshot", {}),
            input_context_hash=row["input_context_hash"],
            created_at=datetime.fromisoformat(row["created_at"]),
            updated_at=datetime.fromisoformat(row["updated_at"]),
        )

    async def update_activity(
        self,
        user: AuthenticatedUser,
        token: str,
        activity_id: str,
        update_req: UpdateActivityStatusRequest,
    ) -> ActivityItemDomain:
        now_iso = datetime.now(ZoneInfo(self._settings.default_timezone)).isoformat()
        patch_payload: dict[str, Any] = {
            "action_status": update_req.action_status.value,
            "updated_at": now_iso,
        }
        if update_req.action_status == ActionStatus.rescheduled:
            if update_req.suggested_start:
                patch_payload["suggested_start"] = update_req.suggested_start.isoformat()
            if update_req.suggested_end:
                patch_payload["suggested_end"] = update_req.suggested_end.isoformat()

        rows = await self._db.request(
            "PATCH",
            "activity_events",
            token,
            params={"id": f"eq.{activity_id}"},
            json=patch_payload,
            prefer="return=representation",
        )
        if not rows:
            raise NotFoundError("Activity item not found or access denied.")

        a = rows[0]
        return ActivityItemDomain(
            id=a["id"],
            daily_plan_id=a["daily_plan_id"],
            activity_type=ActivityType(a["activity_type"]),
            title=a["title"],
            description=a["description"],
            original_time=datetime.fromisoformat(a["original_time"])
            if a.get("original_time")
            else None,
            suggested_start=datetime.fromisoformat(a["suggested_start"]),
            suggested_end=datetime.fromisoformat(a["suggested_end"]),
            forecast_pm25=float(a["forecast_pm25"]) if a.get("forecast_pm25") is not None else None,
            forecast_aqi_category=a.get("forecast_aqi_category"),
            reason=a["reason"],
            action_status=ActionStatus(a["action_status"]),
            rule_id=a.get("rule_id"),
            created_at=datetime.fromisoformat(a["created_at"]),
            updated_at=datetime.fromisoformat(a["updated_at"]),
        )
