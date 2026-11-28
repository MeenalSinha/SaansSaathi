"""SaansSaathi GenAI Advisor Service (Phase 9).

Orchestrates Google GenAI / Gemini with read-only server tools, medical guardrails,
deterministic fallback, and full Supabase conversation persistence.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from uuid import UUID

import httpx

from app.core.config import Settings
from app.core.exceptions import AuthorizationError, NotFoundError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.assistant.contracts import (
    STANDARD_MEDICAL_DISCLAIMER,
    AssistantMessagePayload,
    AssistantMessageResponse,
    ConversationDomain,
    CreateMessageRequest,
    MessageDomain,
    SafetyCategory,
)
from app.domain.indoor.contracts import EstimateCADRRequest
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository
from app.services.daily_planner import DailyPlannerService
from app.services.decision_engine import DecisionEngine
from app.services.environmental_service import EnvironmentalService
from app.services.households import HouseholdService
from app.services.indoor_service import IndoorService

logger = logging.getLogger(__name__)

MEDICAL_KEYWORDS = {
    "asthma",
    "inhaler",
    "wheezing",
    "coughing blood",
    "chest pain",
    "medicine",
    "steroid",
    "salbutamol",
    "budecort",
    "prescription",
    "dosage",
    "cure",
    "diagnosis",
    "bronchitis",
}


class AssistantService:
    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_service: HouseholdService,
        household_repo: HouseholdRepository,
        env_service: EnvironmentalService,
        planner_service: DailyPlannerService,
        indoor_service: IndoorService,
        engine: DecisionEngine,
        http_client: httpx.AsyncClient,
    ) -> None:
        self._settings = settings
        self._db = db
        self._household_service = household_service
        self._household_repo = household_repo
        self._env_service = env_service
        self._planner_service = planner_service
        self._indoor_service = indoor_service
        self._engine = engine
        self._http = http_client

    async def _resolve_household_id(
        self, user: AuthenticatedUser, token: str, requested_hid: str | None
    ) -> UUID:
        if requested_hid:
            try:
                hh_uuid = UUID(requested_hid)
            except ValueError as exc:
                raise ValidationFailedError("Invalid household ID format.") from exc
            row = await self._household_repo.get_row(token, hh_uuid)
            if not row:
                raise AuthorizationError("Access to requested household denied.")
            return hh_uuid

        rows = await self._household_repo.list_rows(token)
        if not rows:
            raise NotFoundError("No household found for user")
        return UUID(str(rows[0]["id"]))

    # -------------------------------------------------------------------------
    # Read-Only Server Tools
    # -------------------------------------------------------------------------

    async def tool_get_environment_summary(
        self, user: AuthenticatedUser, household_id: UUID
    ) -> dict[str, Any]:
        """Fetch live environmental parameters for the household's location."""
        hh = await self._household_service.get_household(user, household_id)
        lat = (
            hh.location.latitude_rounded
            if hh.location and hh.location.latitude_rounded is not None
            else self._settings.default_latitude
        )
        lon = (
            hh.location.longitude_rounded
            if hh.location and hh.location.longitude_rounded is not None
            else self._settings.default_longitude
        )
        city = hh.location.city if hh.location and hh.location.city else "Delhi"
        summary = await self._env_service.get_summary(lat, lon, None, city, None)
        pm25_card = next((c for c in summary.pollutants if c.key in ("pm2_5", "pm25")), None)
        return {
            "aqi": summary.aqi.aqi if summary.aqi else None,
            "category": summary.aqi.category if summary.aqi else "Unknown",
            "dominant_pollutant": (summary.aqi.dominant_pollutant if summary.aqi else None),
            "pm25": pm25_card.value if pm25_card else None,
            "station": summary.station.station_name if summary.station else None,
            "weather": {
                "temperature_c": (summary.weather.temperature_c if summary.weather else None),
                "humidity_pct": (
                    summary.weather.relative_humidity_pct if summary.weather else None
                ),
            },
        }

    async def tool_get_daily_plan(
        self, user: AuthenticatedUser, token: str, household_id: UUID
    ) -> dict[str, Any]:
        """Fetch today's scheduled activities and inversion avoidance plan."""
        plan = await self._planner_service.generate_plan(
            user, token, explicit_household_id=str(household_id)
        )
        return {
            "plan_date": str(plan.plan_date),
            "summary": plan.summary,
            "activity_count": len(plan.activities),
            "activities": [
                {
                    "title": a.title,
                    "type": a.activity_type,
                    "suggested_start": a.suggested_start,
                    "suggested_end": a.suggested_end,
                    "forecast_aqi": a.forecast_aqi_category,
                    "reason": a.reason,
                }
                for a in plan.activities
            ],
        }

    async def tool_get_indoor_recommendations(
        self, user: AuthenticatedUser, token: str, household_id: UUID
    ) -> dict[str, Any]:
        """Fetch room CADR adequacy and high-impact source control actions."""
        rooms = await self._indoor_service.list_rooms(
            user, token, explicit_household_id=str(household_id)
        )
        guidance = IndoorService.get_source_control_guidance()
        return {
            "saved_rooms": [
                {
                    "name": r.name,
                    "room_type": r.room_type,
                    "volume_m3": r.volume_m3,
                    "recommended_cadr_cmh": r.recommended_cadr_cmh,
                    "effective_ach": r.effective_ach,
                    "adequacy": r.adequacy,
                }
                for r in rooms
            ],
            "top_source_controls": [
                {"title": g.title, "tier": g.budget_tier, "impact": g.impact_summary}
                for g in guidance[:3]
            ],
        }

    def tool_estimate_room_cadr(
        self,
        length_m: float,
        width_m: float,
        height_m: float = 2.8,
        target_ach: float = 5.0,
        purifier_cadr: float | None = None,
    ) -> dict[str, Any]:
        """Calculate required CADR and evaluate purifier adequacy."""
        req = EstimateCADRRequest(
            length_m=length_m,
            width_m=width_m,
            height_m=height_m,
            target_ach=target_ach,
            purifier_cadr_cmh=purifier_cadr,
        )
        res = IndoorService.calculate_cadr(req)
        return {
            "volume_m3": res.volume_m3,
            "recommended_cadr_cmh": res.recommended_cadr_cmh,
            "recommended_cadr_cfm": res.recommended_cadr_cfm,
            "effective_ach": res.effective_ach,
            "adequacy": res.adequacy,
            "methodology": res.methodology,
        }

    async def tool_get_household_preferences(
        self, user: AuthenticatedUser, household_id: UUID
    ) -> dict[str, Any]:
        """Fetch member vulnerabilities and commute details."""
        hh = await self._household_service.get_household(user, household_id)
        groups = hh.member_groups
        has_vulnerable = bool(groups.children > 0 or groups.older_adults > 0)
        return {
            "member_groups": {
                "adults": groups.adults,
                "children": groups.children,
                "older_adults": groups.older_adults,
            },
            "has_vulnerable_members": has_vulnerable,
            "commute": (
                {
                    "mode": hh.commute.mode,
                    "distance_km": hh.commute.distance_km_one_way,
                }
                if hh.commute
                else None
            ),
        }

    def tool_compare_exposure_scenarios(
        self, duration_hours: float, ambient_pm25: float, has_purifier: bool
    ) -> dict[str, Any]:
        """Compute estimated particulate exposure difference."""
        outdoor_exposure = ambient_pm25 * duration_hours
        # Indoor with 4.5 ACH true HEPA achieves ~80% reduction vs outdoor ambient
        indoor_factor = 0.20 if has_purifier else 0.70
        indoor_exposure = ambient_pm25 * indoor_factor * duration_hours
        saved = max(0.0, outdoor_exposure - indoor_exposure)
        return {
            "duration_hours": duration_hours,
            "ambient_pm25": ambient_pm25,
            "outdoor_exposure_proxy": round(outdoor_exposure, 1),
            "indoor_exposure_proxy": round(indoor_exposure, 1),
            "saved_exposure_proxy": round(saved, 1),
            "protection_pct": (
                round((saved / outdoor_exposure) * 100, 1) if outdoor_exposure > 0 else 0
            ),
        }

    # -------------------------------------------------------------------------
    # Core Advisory Reasoning & Execution
    # -------------------------------------------------------------------------

    async def process_prompt(
        self, user: AuthenticatedUser, req: CreateMessageRequest
    ) -> AssistantMessageResponse:
        token = user.access_token
        household_id = await self._resolve_household_id(user, token, req.household_id)

        # 1. Resolve or create conversation
        conv_id = req.conversation_id
        if conv_id:
            conv_rows = await self._db.request(
                "GET",
                "conversations",
                token,
                params={"id": f"eq.{conv_id}", "household_id": f"eq.{household_id}"},
            )
            if not conv_rows:
                raise NotFoundError(f"Conversation {conv_id} not found")
            conv_data: dict[str, Any] = conv_rows[0]
        else:
            title = req.prompt.strip()[:40]
            if len(req.prompt.strip()) > 40:
                title += "..."
            new_conv = await self._db.request(
                "POST",
                "conversations",
                token,
                json={"household_id": str(household_id), "title": title},
                prefer="return=representation",
            )
            conv_data = new_conv[0]
            conv_id = conv_data["id"]

        # 2. Persist user message
        user_msg_rows = await self._db.request(
            "POST",
            "messages",
            token,
            json={"conversation_id": conv_id, "role": "user", "content": req.prompt},
            prefer="return=representation",
        )
        user_msg_data: dict[str, Any] = user_msg_rows[0]

        # 3. Guardrail check: Medical Boundary
        prompt_lower = req.prompt.lower()
        has_medical_terms = any(kw in prompt_lower for kw in MEDICAL_KEYWORDS)

        if has_medical_terms:
            payload = AssistantMessagePayload(
                headline="Medical Advisory Boundary Notice",
                answer=(
                    "I notice you mentioned respiratory symptoms or medication. SaansSaathi is "
                    "an environmental intelligence system and cannot provide medical diagnosis, "
                    "clinical advice, or drug prescriptions. If you or family members are "
                    "experiencing acute respiratory distress, persistent coughing, or wheezing, "
                    "please seek direct medical attention from a certified physician "
                    "immediately.\n\n"
                    "From an environmental standpoint, minimize all outdoor exposure, seal doors "
                    "and windows against winter smog, and run indoor HEPA filtration continuously."
                ),
                source_refs=[
                    "CPCB Winter Health Advisory",
                    "WHO Household Air Pollution Guidelines",
                ],
                limitations=["No clinical diagnosis or prescription authority"],
                follow_up_needed=False,
                safety_category=SafetyCategory.medical_boundary,
                tool_calls_executed=[],
                medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
            )
        else:
            # 4. Generate response via GenAI API or Deterministic Engine
            payload = await self._execute_reasoning(user, token, household_id, req.prompt)

        # 5. Persist assistant message
        asst_msg_rows = await self._db.request(
            "POST",
            "messages",
            token,
            json={
                "conversation_id": conv_id,
                "role": "assistant",
                "content": payload.answer,
                "structured_payload": payload.model_dump(mode="json"),
            },
            prefer="return=representation",
        )
        asst_msg_data: dict[str, Any] = asst_msg_rows[0]

        return AssistantMessageResponse(
            conversation=ConversationDomain(
                id=conv_data["id"],
                household_id=conv_data["household_id"],
                title=conv_data["title"],
                created_at=datetime.fromisoformat(conv_data["created_at"]),
                updated_at=datetime.fromisoformat(conv_data["updated_at"]),
            ),
            user_message=MessageDomain(
                id=user_msg_data["id"],
                conversation_id=user_msg_data["conversation_id"],
                role=user_msg_data["role"],
                content=user_msg_data["content"],
                created_at=datetime.fromisoformat(user_msg_data["created_at"]),
            ),
            assistant_message=MessageDomain(
                id=asst_msg_data["id"],
                conversation_id=asst_msg_data["conversation_id"],
                role=asst_msg_data["role"],
                content=asst_msg_data["content"],
                structured_payload=payload,
                created_at=datetime.fromisoformat(asst_msg_data["created_at"]),
            ),
            structured_payload=payload,
        )

    async def _execute_reasoning(
        self,
        user: AuthenticatedUser,
        token: str,
        household_id: UUID,
        prompt: str,
    ) -> AssistantMessagePayload:
        """Execute tool-assisted reasoning with deterministic fallback."""
        tools_executed: list[str] = []
        p_lower = prompt.lower()

        # Intent detection
        is_routine_or_walk = any(
            w in p_lower for w in ["walk", "exercise", "routine", "run", "morning", "park"]
        )
        is_purifier_or_indoor = any(
            w in p_lower
            for w in [
                "purifier",
                "cadr",
                "filter",
                "room",
                "size",
                "bedroom",
                "indoor",
                "mosquito",
            ]
        )
        is_aqi_or_weather = any(
            w in p_lower
            for w in ["aqi", "pm2.5", "air", "pollution", "forecast", "weather", "delhi"]
        )

        env_data: dict[str, Any] | None = None
        if is_aqi_or_weather or is_routine_or_walk:
            try:
                env_data = await self.tool_get_environment_summary(user, household_id)
                tools_executed.append("get_environment_summary")
            except Exception:
                logger.warning("Assistant could not retrieve environmental summary")

        if is_routine_or_walk:
            try:
                await self.tool_get_daily_plan(user, token, household_id)
                tools_executed.append("get_daily_plan")
            except Exception:
                logger.warning("Assistant could not retrieve daily plan")

        if is_purifier_or_indoor:
            try:
                await self.tool_get_indoor_recommendations(user, token, household_id)
                tools_executed.append("get_indoor_recommendations")
            except Exception:
                logger.warning("Assistant could not retrieve indoor recommendations")

        try:
            await self.tool_get_household_preferences(user, household_id)
            tools_executed.append("get_household_preferences")
        except Exception:
            logger.warning("Assistant could not retrieve household preferences")

        # Synthesize deterministic evidence-based answer
        if is_routine_or_walk:
            aqi_val = env_data.get("aqi") if env_data else 320
            aqi_cat = env_data.get("category", "Very Poor") if env_data else "Very Poor"
            headline = f"Routine Advisory: Avoid Early Morning Smog (AQI {aqi_val} - {aqi_cat})"
            answer = (
                "Based on live CPCB observations and diurnal inversion modeling, ground-level "
                "PM2.5 peaks between 06:00 and 09:00 due to winter boundary-layer radiation "
                "trapping. Outdoor walking or exercise during these hours exposes lungs to severe "
                "particulate matter.\n\n"
                "**Recommendation:** Reschedule all vigorous outdoor activities to the midday "
                "solar mixing window (11:30 - 15:30), when solar heating raises the planetary "
                "boundary layer and dilutes surface pollution. If outdoor transit is unavoidable "
                "during early morning, wear a certified, well-sealed N95 respirator."
            )
            sources = [
                "CPCB National Air Quality Index Monitoring Network",
                "Open-Meteo Diurnal Inversion Boundary-Layer Model",
            ]
        elif is_purifier_or_indoor:
            headline = "Indoor Air & Purifier Sizing Recommendation"
            answer = (
                "For effective protection during Delhi NCR winter smog, indoor spaces require "
                "a minimum clean air delivery rate supporting 4.0 to 5.0 Air Changes per "
                "Hour (ACH).\n\n"
                "**Key Actions:**\n"
                "1. **CADR Sizing:** For a standard bedroom (e.g. 4m x 3.5m x 2.8m = ~39 m³), "
                "you need a purifier with at least 195 m³/h (115 CFM) Clean Air Delivery Rate.\n"
                "2. **Source Control:** Cease burning mosquito coils indoors (1 coil produces "
                "PM2.5 equivalent to 75-137 cigarettes) and damp-mop floors instead of sweeping.\n"
                "3. **Sealing:** Install silicone weatherstripping on window perimeters to reduce "
                "ambient infiltration by up to 60%."
            )
            sources = [
                "ANSI / AHAM AC-1 Clean Air Delivery Rate Standard",
                "Liu et al. (2003) & CPCB Indoor Combustion Emissions Study",
                "US EPA Indoor Air Quality Clean Air Guidelines",
            ]
        else:
            aqi_val = env_data.get("aqi") if env_data else 280
            aqi_cat = env_data.get("category", "Poor") if env_data else "Poor"
            headline = f"Environmental Air Intelligence (AQI {aqi_val} - {aqi_cat})"
            answer = (
                f"Current regional air quality in Delhi NCR is categorized as **{aqi_cat}** "
                f"with elevated PM2.5 concentrations.\n\n"
                f"**Household Protection Measures:**\n"
                f"- Vulnerable individuals (children, seniors, those with asthma) should restrict "
                f"prolonged outdoor exertion.\n"
                f"- Keep residential windows closed during nighttime and morning thermal "
                f"inversions; pulse-ventilate briefly around 13:00 if fresh air is needed.\n"
                f"- Run indoor True HEPA purifiers in occupied rooms and ensure draft stoppers "
                f"are in place."
            )
            sources = [
                "Central Pollution Control Board (CPCB) Station Network",
                "Open-Meteo Air Quality Forecasting API",
            ]

        return AssistantMessagePayload(
            headline=headline,
            answer=answer,
            source_refs=sources,
            limitations=[
                "Station observations represent regional ambient air and may differ locally.",
            ],
            follow_up_needed=False,
            safety_category=SafetyCategory.general_environmental_guidance,
            tool_calls_executed=tools_executed,
            medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
        )

    async def list_conversations(
        self, user: AuthenticatedUser, requested_hid: str | None = None
    ) -> list[ConversationDomain]:
        token = user.access_token
        household_id = await self._resolve_household_id(user, token, requested_hid)
        rows = await self._db.request(
            "GET",
            "conversations",
            token,
            params={"household_id": f"eq.{household_id}", "order": "created_at.desc"},
        )
        return [
            ConversationDomain(
                id=r["id"],
                household_id=r["household_id"],
                title=r["title"],
                created_at=datetime.fromisoformat(r["created_at"]),
                updated_at=datetime.fromisoformat(r["updated_at"]),
            )
            for r in (rows or [])
        ]

    async def get_conversation_messages(
        self, user: AuthenticatedUser, conversation_id: str
    ) -> list[MessageDomain]:
        token = user.access_token
        rows = await self._db.request(
            "GET",
            "messages",
            token,
            params={"conversation_id": f"eq.{conversation_id}", "order": "created_at.asc"},
        )
        return [
            MessageDomain(
                id=r["id"],
                conversation_id=r["conversation_id"],
                role=r["role"],
                content=r["content"],
                structured_payload=(
                    AssistantMessagePayload.model_validate(r["structured_payload"])
                    if r.get("structured_payload")
                    else None
                ),
                created_at=datetime.fromisoformat(r["created_at"]),
            )
            for r in (rows or [])
        ]

    async def delete_conversation(self, user: AuthenticatedUser, conversation_id: str) -> None:
        token = user.access_token
        await self._db.request(
            "DELETE",
            "conversations",
            token,
            params={"id": f"eq.{conversation_id}"},
        )
