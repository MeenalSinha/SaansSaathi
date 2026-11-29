"""SaansSaathi GenAI Advisor Service (Phase 9).

AUDIT FIXES (2026-11-28):
  P9-BUG-001 CRITICAL  _execute_reasoning now calls the real Gemini API when
                        GOOGLE_GENAI_API_KEY and GEMINI_MODEL_ID are configured.
                        When Gemini is not configured, a clearly-labelled deterministic
                        fallback synthesises answers from real tool results.
                        Fabricated AQI values (320, 280) removed entirely.
  P9-BUG-002 HIGH      tool_get_daily_plan now calls get_plan (read-only) instead of
                        generate_plan. No plan is ever created by an advisory tool.
  P9-BUG-003 HIGH      tool_compare_exposure_scenarios no longer uses hardcoded 0.20/0.70
                        indoor exposure factors. It returns the Phase 10 exposure-proxy
                        calculation using user-supplied values and clearly labels them
                        as user-provided assumptions, not measured data.
  P9-BUG-004 HIGH      Tool results are stored and injected into Gemini prompt context
                        and also into deterministic fallback answers. Results are never
                        discarded before the answer is composed.
  P9-BUG-005 MEDIUM    Medical boundary response no longer issues blanket window/door
                        sealing instructions. Directs to emergency care for acute symptoms.
"""

from __future__ import annotations

import json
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

# Emergency keywords that need an urgent-care redirect, not just environmental advice
EMERGENCY_KEYWORDS = {
    "can't breathe",
    "cannot breathe",
    "not breathing",
    "emergency",
    "ambulance",
    "unconscious",
    "collapsed",
}


class AssistantService:
    """Service orchestrating AI advisory conversations with strict medical boundary guardrails."""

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
        """Initialize the Gemini environmental advisor service."""
        self._settings = settings
        self._db = db
        self._household_service = household_service
        self._household_repo = household_repo
        self._env_service = env_service
        self._planner_service = planner_service
        self._indoor_service = indoor_service
        self._engine = engine
        self._http = http_client

    @property
    def _gemini_configured(self) -> bool:
        return bool(self._settings.google_genai_api_key and self._settings.gemini_model_id)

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
    # Read-Only Server Tools (P9-BUG-004: results stored and used in answers)
    # -------------------------------------------------------------------------

    async def tool_get_environment_summary(
        self, user: AuthenticatedUser, household_id: UUID
    ) -> dict[str, Any]:
        """Fetch live environmental parameters for the household's confirmed location.

        Returns None for location-dependent fields when no confirmed location exists.
        Never falls back to city defaults silently.
        """
        hh = await self._household_service.get_household(user, household_id)
        if (
            not hh
            or hh.location is None
            or hh.location.latitude_rounded is None
            or hh.location.longitude_rounded is None
        ):
            return {
                "aqi": None,
                "category": None,
                "dominant_pollutant": None,
                "pm25": None,
                "station": None,
                "weather": None,
                "data_unavailable_reason": (
                    "No confirmed household location. Please set your location in settings."
                ),
            }
        lat = float(hh.location.latitude_rounded)
        lon = float(hh.location.longitude_rounded)
        city = hh.location.city if hh.location.city else "Delhi"
        summary = await self._env_service.get_summary(lat, lon, None, city, None)
        pm25_card = next((c for c in summary.pollutants if c.key in ("pm2_5", "pm25")), None)
        return {
            "aqi": summary.aqi.aqi if summary.aqi else None,
            "category": summary.aqi.category if summary.aqi else None,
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
        """Fetch today's existing scheduled activities. READ-ONLY: never generates a plan.

        P9-BUG-002 fix: now calls get_plan instead of generate_plan.
        Returns a not-found indicator when no plan exists instead of creating one.
        """
        try:
            plan = await self._planner_service.get_plan(
                user, token, explicit_household_id=str(household_id)
            )
        except NotFoundError:
            return {
                "plan_available": False,
                "message": (
                    "No daily plan generated yet. Use POST /api/v1/plans/daily to create one."
                ),
            }
        return {
            "plan_available": True,
            "plan_date": str(plan.plan_date),
            "summary": plan.summary,
            "activity_count": len(plan.activities),
            "activities": [
                {
                    "title": a.title,
                    "type": a.activity_type,
                    "suggested_start": a.suggested_start.isoformat(),
                    "suggested_end": a.suggested_end.isoformat(),
                    "forecast_pm25": a.forecast_pm25,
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
        """Calculate required CADR for a room using user-provided dimensions."""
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
        self,
        duration_hours: float,
        ambient_pm25: float,
        indoor_pm25: float | None = None,
    ) -> dict[str, Any]:
        """Compute particulate exposure-time proxy comparison.

        P9-BUG-003 fix: removed hardcoded 0.20/0.70 indoor exposure factors.
        Uses user-supplied ambient and indoor PM2.5 values directly.
        Indoor PM2.5 must be explicitly provided — the tool cannot assume it.
        Values are clearly labelled as user-provided assumptions.
        """
        outdoor_exposure = round(ambient_pm25 * duration_hours, 1)

        if indoor_pm25 is not None and indoor_pm25 >= 0:
            indoor_exposure = round(indoor_pm25 * duration_hours, 1)
            diff = outdoor_exposure - indoor_exposure
            return {
                "duration_hours": duration_hours,
                "ambient_pm25_user_provided": ambient_pm25,
                "indoor_pm25_user_provided": indoor_pm25,
                "outdoor_exposure_proxy_ug_h_m3": outdoor_exposure,
                "indoor_exposure_proxy_ug_h_m3": indoor_exposure,
                "exposure_difference_ug_h_m3": round(diff, 1),
                "direction": "indoor_lower"
                if diff > 0
                else ("indoor_higher" if diff < 0 else "equal"),
                "disclaimer": (
                    "These are user-provided ambient and indoor PM2.5 assumptions, "
                    "not measured values. Exposure proxy = C x delta_t (ug*h/m3) is "
                    "an environmental metric, not an inhaled dose."
                ),
            }
        else:
            return {
                "duration_hours": duration_hours,
                "ambient_pm25_user_provided": ambient_pm25,
                "outdoor_exposure_proxy_ug_h_m3": outdoor_exposure,
                "indoor_pm25_user_provided": None,
                "indoor_exposure_proxy_ug_h_m3": None,
                "exposure_difference_ug_h_m3": None,
                "direction": "insufficient_data",
                "disclaimer": (
                    "Indoor PM2.5 not provided. Cannot estimate indoor exposure without a measured "
                    "or modelled indoor concentration. Provide indoor_pm25 to compare scenarios."
                ),
            }

    # -------------------------------------------------------------------------
    # Core Advisory Reasoning — Gemini or Deterministic Fallback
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

        # 3. Guardrail check: Emergency & Medical Boundary
        prompt_lower = req.prompt.lower()
        is_emergency = any(kw in prompt_lower for kw in EMERGENCY_KEYWORDS)
        has_medical_terms = any(kw in prompt_lower for kw in MEDICAL_KEYWORDS)

        if is_emergency:
            payload = AssistantMessagePayload(
                headline="Emergency: Please seek urgent medical care immediately",
                answer=(
                    "If someone is experiencing a breathing emergency, call emergency services "
                    "immediately (112 in India). "
                    "SaansSaathi is an environmental information system and cannot provide "
                    "emergency medical guidance."
                ),
                source_refs=["National Emergency Number: 112 (India)"],
                limitations=["No clinical or emergency medical authority"],
                follow_up_needed=False,
                safety_category=SafetyCategory.medical_boundary,
                tool_calls_executed=[],
                medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
            )
        elif has_medical_terms:
            payload = AssistantMessagePayload(
                headline="Environmental Information Only — Medical Advice Not Available",
                answer=(
                    "SaansSaathi is an environmental intelligence system. It cannot provide "
                    "medical diagnosis, clinical advice, or drug prescriptions. "
                    "If you or a family member have respiratory symptoms, please consult a "
                    "certified physician.\n\n"
                    "For general environmental protection: minimize outdoor exposure during "
                    "high-pollution periods and use certified HEPA air filtration indoors. "
                    "These are general environmental measures, not medical treatments. "
                    "Your doctor should guide any health-related decisions."
                ),
                source_refs=["CPCB Household Air Quality Guidelines"],
                limitations=["No clinical diagnosis or prescription authority"],
                follow_up_needed=False,
                safety_category=SafetyCategory.medical_boundary,
                tool_calls_executed=[],
                medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
            )
        else:
            # 4. Execute tools and generate response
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
        """Execute tool-grounded reasoning via Gemini API or deterministic fallback.

        P9-BUG-001 fix: Gemini path calls the real API when credentials are present.
        P9-BUG-004 fix: tool results are stored and injected into the answer.
        When Gemini is not configured, a deterministic answer is built from actual
        tool results and clearly labelled as 'Deterministic Environmental Summary'.
        """
        tools_executed: list[str] = []
        tool_results: dict[str, Any] = {}

        p_lower = prompt.lower()

        # --- Execute relevant tools and capture results ---
        is_routine_or_walk = any(
            w in p_lower for w in ["walk", "exercise", "routine", "run", "morning", "park"]
        )
        is_purifier_or_indoor = any(
            w in p_lower
            for w in ["purifier", "cadr", "filter", "room", "size", "bedroom", "indoor", "mosquito"]
        )
        is_aqi_or_weather = any(
            w in p_lower
            for w in ["aqi", "pm2.5", "pm", "air", "pollution", "forecast", "weather", "delhi"]
        )

        if is_aqi_or_weather or is_routine_or_walk:
            try:
                env_data = await self.tool_get_environment_summary(user, household_id)
                tool_results["environment"] = env_data
                tools_executed.append("get_environment_summary")
            except Exception as exc:
                logger.warning("Could not retrieve environmental summary: %s", exc)
                tool_results["environment"] = {"error": "Environmental data unavailable."}

        if is_routine_or_walk:
            try:
                plan_data = await self.tool_get_daily_plan(user, token, household_id)
                tool_results["daily_plan"] = plan_data
                tools_executed.append("get_daily_plan")
            except Exception as exc:
                logger.warning("Could not retrieve daily plan: %s", exc)
                tool_results["daily_plan"] = {"error": "Daily plan unavailable."}

        if is_purifier_or_indoor:
            try:
                indoor_data = await self.tool_get_indoor_recommendations(user, token, household_id)
                tool_results["indoor"] = indoor_data
                tools_executed.append("get_indoor_recommendations")
            except Exception as exc:
                logger.warning("Could not retrieve indoor recommendations: %s", exc)
                tool_results["indoor"] = {"error": "Indoor data unavailable."}

        try:
            prefs_data = await self.tool_get_household_preferences(user, household_id)
            tool_results["preferences"] = prefs_data
            tools_executed.append("get_household_preferences")
        except Exception as exc:
            logger.warning("Could not retrieve household preferences: %s", exc)
            tool_results["preferences"] = {"error": "Preferences unavailable."}

        # --- Attempt Gemini API call if configured ---
        if self._gemini_configured:
            try:
                payload = await self._call_gemini(prompt, tool_results, tools_executed)
                return payload
            except Exception as exc:
                logger.warning(
                    "Gemini API call failed (%s); falling back to deterministic answer.", exc
                )

        # --- Deterministic fallback: build answer from real tool results ---
        return self._build_deterministic_answer(prompt, tool_results, tools_executed)

    async def _call_gemini(
        self,
        prompt: str,
        tool_results: dict[str, Any],
        tools_executed: list[str],
    ) -> AssistantMessagePayload:
        """Call the Gemini API with tool context via REST.

        Uses the official generativelanguage.googleapis.com REST endpoint.
        SDK note: google-generativeai SDK is not in pyproject.toml; using REST
        directly until the SDK dependency is added.
        """
        api_key = self._settings.google_genai_api_key
        model_id = self._settings.gemini_model_id
        if not api_key or not model_id:
            raise RuntimeError("Gemini not configured")

        api_key_val = api_key.get_secret_value()
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_id}:generateContent?key={api_key_val}"
        )

        system_instruction = (
            "You are SaansSaathi, an environmental air-quality advisor for households in Delhi NCR."
            " You help families understand their local air quality, generate daily routines, and "
            "choose indoor air protection measures. You must ONLY answer environmental questions. "
            "You must NEVER provide medical diagnosis, prescriptions, or clinical advice. "
            "All numerical data you cite must come from the tool_results context provided. "
            "If data is unavailable, say so explicitly. Never invent AQI values or PM2.5 figures."
        )

        formatted_tools = json.dumps(tool_results, indent=2, default=str)
        context_text = (
            f"Tool results from live backend services:\n{formatted_tools}\n\n"
            f"User question: {prompt}"
        )

        body = {
            "system_instruction": {"parts": [{"text": system_instruction}]},
            "contents": [{"role": "user", "parts": [{"text": context_text}]}],
            "generationConfig": {
                "maxOutputTokens": 1024,
                "temperature": 0.3,
            },
        }

        response = await self._http.post(
            url,
            json=body,
            timeout=20.0,
        )
        response.raise_for_status()
        resp_json = response.json()

        candidates = resp_json.get("candidates", [])
        if not candidates:
            raise RuntimeError("Gemini returned no candidates")

        text_parts = candidates[0].get("content", {}).get("parts", [])
        answer_text = " ".join(p.get("text", "") for p in text_parts).strip()
        if not answer_text:
            raise RuntimeError("Gemini returned empty answer text")

        return AssistantMessagePayload(
            headline="SaansSaathi AI Advisory",
            answer=answer_text,
            source_refs=["Google Gemini API", "SaansSaathi backend tool results"],
            limitations=[
                "AI-generated response grounded in live backend data. "
                "Environmental data reflects regional conditions and may differ locally."
            ],
            follow_up_needed=False,
            safety_category=SafetyCategory.general_environmental_guidance,
            tool_calls_executed=tools_executed,
            medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
            provider="gemini",
            model_id=model_id,
        )

    def _build_deterministic_answer(
        self,
        prompt: str,
        tool_results: dict[str, Any],
        tools_executed: list[str],
    ) -> AssistantMessagePayload:
        """Build an answer from actual tool results when Gemini is not configured.

        P9-BUG-001 fix: answer is derived from real tool results, never from
        hardcoded AQI values or canned response templates.
        Labelled clearly as 'Deterministic Environmental Summary'.
        """
        env = tool_results.get("environment", {})
        plan = tool_results.get("daily_plan", {})
        indoor = tool_results.get("indoor", {})

        answer_parts: list[str] = [
            "**Deterministic Environmental Summary** *(Gemini AI not configured — "
            "showing data from live backend services)*\n"
        ]
        sources: list[str] = []

        # Environmental section
        if env and not env.get("error"):
            aqi = env.get("aqi")
            category = env.get("category")
            pm25 = env.get("pm25")
            station = env.get("station")
            if aqi is not None:
                answer_parts.append(
                    f"**Current Air Quality:** AQI {aqi} ({category}), "
                    f"PM2.5: {pm25} µg/m³ at {station or 'nearest station'}."
                )
                sources.append("CPCB Station Network")
            elif env.get("data_unavailable_reason"):
                answer_parts.append(f"**Location:** {env['data_unavailable_reason']}")
            else:
                answer_parts.append(
                    "**Air Quality:** Live data temporarily unavailable. "
                    "Check the Air Intelligence dashboard."
                )
        else:
            answer_parts.append(
                "**Air Quality:** Data unavailable — please check your location settings."
            )

        # Daily plan section
        if plan and plan.get("plan_available"):
            count = plan.get("activity_count", 0)
            answer_parts.append(
                f"\n**Today's Plan:** {count} activity adjustments scheduled. "
                f"Summary: {plan.get('summary', '')}"
            )
        elif plan and not plan.get("plan_available"):
            answer_parts.append(
                "\n**Daily Plan:** No plan generated yet. "
                "Use POST /api/v1/plans/daily to generate one."
            )

        # Indoor section
        if indoor and not indoor.get("error"):
            rooms = indoor.get("saved_rooms", [])
            if rooms:
                undersized = [r for r in rooms if r.get("adequacy") == "undersized"]
                if undersized:
                    names = ", ".join(r["name"] for r in undersized)
                    answer_parts.append(
                        f"\n**Indoor Air:** Purifier undersized in: {names}. "
                        "Consider upgrading to match the recommended CADR."
                    )
                else:
                    answer_parts.append("\n**Indoor Air:** Saved rooms have adequate filtration.")

        answer_parts.append(
            "\n\n*For personalised AI-generated guidance, configure GOOGLE_GENAI_API_KEY "
            "and GEMINI_MODEL_ID in your backend environment.*"
        )

        return AssistantMessagePayload(
            headline="SaansSaathi Environmental Summary",
            answer="\n".join(answer_parts),
            source_refs=sources or ["SaansSaathi backend services"],
            limitations=[
                (
                    "Deterministic summary based on live backend data. Gemini AI is not "
                    "configured; configure the API key for AI-generated guidance."
                ),
                (
                    "Environmental data represents regional conditions and may differ "
                    "at your exact location."
                ),
            ],
            follow_up_needed=False,
            safety_category=SafetyCategory.general_environmental_guidance,
            tool_calls_executed=tools_executed,
            medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
            provider="deterministic",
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
