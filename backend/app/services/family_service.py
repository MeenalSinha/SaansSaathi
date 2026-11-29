"""Family Protection Intelligence service.

Provides structured, coarse-group-based precautions for households (adults, children,
older adults, general household) without collecting individual child identities,
diagnoses, medications, or school names.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.family.contracts import (
    FamilyPriority,
    FamilyProtectionSummary,
    FamilyRecommendationCard,
    TargetGroup,
)
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository
from app.schemas.household import MemberGroups
from app.services.decision_engine import DecisionEngine
from app.services.environmental_service import EnvironmentalService
from app.services.households import HouseholdService

logger = logging.getLogger("app.family_service")

# CPCB NAQI and public health ambient PM2.5 thresholds (µg/m³)
PM25_THRESHOLD_MODERATE: float = 60.0
PM25_THRESHOLD_POOR: float = 90.0
PM25_THRESHOLD_VERY_POOR: float = 120.0
PM25_THRESHOLD_ELEVATED_RISK: float = 150.0

STANDARD_FAMILY_DISCLAIMER = (
    "Family protection guidance is based on regional environmental observations, forecasts, "
    "and published public-health literature. It is not clinical advice, medical diagnosis, or "
    "a personalized medical assessment. In case of acute respiratory distress, seek immediate "
    "medical care or call the National Emergency helpline (112)."
)


class FamilyProtectionService:
    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_service: HouseholdService,
        household_repo: HouseholdRepository,
        env_service: EnvironmentalService,
        decision_engine: DecisionEngine,
    ) -> None:
        self._settings = settings
        self._db = db
        self._household_service = household_service
        self._household_repo = household_repo
        self._env_service = env_service
        self._decision_engine = decision_engine

    async def _resolve_household_id(
        self, user: AuthenticatedUser, token: str, explicit_id: str | None = None
    ) -> UUID:
        if explicit_id:
            try:
                hid = UUID(explicit_id)
            except ValueError as err:
                raise ValidationFailedError("Invalid household ID format.") from err
            # Membership verification
            await self._household_service.get_household(user, hid)
            return hid

        rows = await self._db.request(
            "GET",
            "household_memberships",
            token,
            params={"user_id": f"eq.{user.id}", "select": "household_id", "limit": "1"},
        )
        if not rows:
            raise NotFoundError("No household profile found for current user.")
        return UUID(rows[0]["household_id"])

    async def get_family_protection(
        self, user: AuthenticatedUser, token: str, requested_hid: str | None = None
    ) -> FamilyProtectionSummary:
        """Evaluate and return family-group specific protection guidance."""
        household_id = await self._resolve_household_id(user, token, requested_hid)
        hh = await self._household_service.get_household(user, household_id)

        # Retrieve preferences including conservative_guidance
        pref_rows = await self._db.request(
            "GET",
            "household_preferences",
            token,
            params={"household_id": f"eq.{household_id}", "limit": "1"},
        )
        pref_data = pref_rows[0] if pref_rows else {}
        conservative_mode = bool(pref_data.get("conservative_guidance", False))

        members = hh.member_groups
        active_groups = {
            "adults": members.adults,
            "children": members.children,
            "older_adults": members.older_adults,
        }

        tz = ZoneInfo(self._settings.default_timezone)
        now_dt = datetime.now(tz)

        # Check location
        loc = hh.location
        if loc is None or loc.latitude_rounded is None or loc.longitude_rounded is None:
            return FamilyProtectionSummary(
                household_id=household_id,
                generated_at=now_dt,
                aqi=None,
                aqi_category=None,
                pm25=None,
                dominant_pollutant=None,
                active_member_groups=active_groups,
                conservative_guidance_active=conservative_mode,
                today_priorities=[
                    "Please set and confirm your household location in settings to receive "
                    "localized family protection guidance."
                ],
                group_recommendations={},
                source_refs=["CPCB NAQI Guidelines"],
                disclaimer=STANDARD_FAMILY_DISCLAIMER,
            )

        lat = float(loc.latitude_rounded)
        lon = float(loc.longitude_rounded)
        # Use verified city if present, do not fabricate default "Delhi"
        city = loc.city

        summary = await self._env_service.get_summary(lat, lon, None, city, None)
        pm25_card = next((c for c in summary.pollutants if c.key in ("pm2_5", "pm25")), None)
        current_pm25 = pm25_card.value if pm25_card else None
        current_aqi = summary.aqi.aqi if summary.aqi else None
        aqi_category = summary.aqi.category if summary.aqi else "unknown"
        dominant_pol = summary.aqi.dominant_pollutant if summary.aqi else "PM2.5"

        # Determine forecast trend with accurate 6-hour window handling midnight transitions
        forecast_points, _ = await self._env_service.get_forecast(lat, lon)
        trend = "steady"
        six_hours_later = now_dt + timedelta(hours=6)
        if forecast_points and current_pm25 is not None:
            future_pm25s = [
                fp.value
                for fp in forecast_points
                if fp.pollutant.value in ("pm2_5", "pm25")
                and fp.value is not None
                and fp.valid_at > now_dt
                and fp.valid_at <= six_hours_later
            ]
            if future_pm25s:
                avg_future = sum(future_pm25s) / len(future_pm25s)
                if avg_future < current_pm25 * 0.85:
                    trend = "improving_afternoon"
                elif avg_future > current_pm25 * 1.15:
                    trend = "worsening_evening"

        # Integrate Phase 6 Deterministic Decision Engine
        engine_context = {
            "aqi": current_aqi,
            "pm2_5": current_pm25,
            "has_children": members.children > 0,
            "has_older_adults": members.older_adults > 0,
            "is_vulnerable": conservative_mode or members.children > 0 or members.older_adults > 0,
            "has_commute": True,
        }
        engine_recs, _, _, _ = self._decision_engine.evaluate(engine_context)

        # Build group-specific recommendation cards
        cards_by_group: dict[str, list[FamilyRecommendationCard]] = {
            TargetGroup.general_household.value: [],
            TargetGroup.children.value: [],
            TargetGroup.older_adults.value: [],
            TargetGroup.adults.value: [],
        }
        today_priorities: list[str] = []

        # ----------------------------------------------------------------------
        # If real-time PM2.5 is unavailable, do NOT fabricate or substitute 50.0.
        # Report honest insufficient-data state for metric-dependent rules.
        # ----------------------------------------------------------------------
        if current_pm25 is None:
            cards_by_group[TargetGroup.general_household.value].append(
                FamilyRecommendationCard(
                    id=str(uuid4()),
                    target_group=TargetGroup.general_household,
                    title="Indoor Source Control (Baseline Hygiene)",
                    action=(
                        "Refrain from burning agarbatti (incense sticks), dhoop, or unvented "
                        "mosquito coils in living spaces; run kitchen exhaust hoods "
                        "whenever cooking."
                    ),
                    reason=(
                        "Indoor combustion produces intense local particulate plumes in closed "
                        "rooms regardless of ambient air quality."
                    ),
                    trigger_condition="Core residential air hygiene guideline",
                    current_metric_summary=(
                        "Local ambient PM2.5 unavailable (monitoring sensor offline)"
                    ),
                    forecast_trend=trend,
                    source_reference="WHO Indoor Air Quality Guidelines / CPCB Guidelines",
                    priority=FamilyPriority.high,
                    validity_hours=24,
                    limitations="Applies to all indoor residential rooms.",
                    rule_id="RULE_FAM_GEN_001",
                    timestamp=now_dt,
                )
            )
            today_priorities.append(
                "Local ambient PM2.5 is temporarily unavailable. Practice baseline indoor source "
                "control (refrain from incense and unvented smoke)."
            )

            # Include any high-level fallback recommendations from DecisionEngine
            for rec in engine_recs:
                if rec.urgency.upper() == "URGENT" or rec.priority >= 80:
                    today_priorities.append(rec.title)

            return FamilyProtectionSummary(
                household_id=household_id,
                generated_at=now_dt,
                aqi=current_aqi,
                aqi_category=aqi_category,
                pm25=None,
                dominant_pollutant=dominant_pol,
                active_member_groups=active_groups,
                conservative_guidance_active=conservative_mode,
                today_priorities=list(dict.fromkeys(today_priorities)),
                group_recommendations=cards_by_group,
                source_refs=[
                    "Central Pollution Control Board (CPCB) NAQI Guidelines",
                    "WHO Indoor Air Quality Guidelines",
                ],
                disclaimer=STANDARD_FAMILY_DISCLAIMER,
            )

        # Numeric PM2.5 is verified present (including 0.0 as clean air)
        pm25_val = current_pm25

        # ----------------------------------------------------------------------
        # 1. General Household Recommendations
        # ----------------------------------------------------------------------
        cards_by_group[TargetGroup.general_household.value].append(
            FamilyRecommendationCard(
                id=str(uuid4()),
                target_group=TargetGroup.general_household,
                title="Eliminate Indoor Incense & Unvented Smoke",
                action=(
                    "Refrain from burning agarbatti (incense sticks), dhoop, or unvented mosquito "
                    "coils in living spaces; run kitchen exhaust hoods whenever cooking."
                ),
                reason=(
                    "Indoor combustion sources emit fine particulates exceeding safe limits in "
                    "closed rooms, adding significantly to baseline exposure for all family "
                    "members."
                ),
                trigger_condition="Core household air hygiene standard",
                current_metric_summary=f"Ambient PM2.5: {pm25_val:.0f} µg/m³",
                forecast_trend=trend,
                source_reference="WHO Indoor Air Quality Guidelines / CPCB Indoor Guidelines",
                priority=FamilyPriority.high,
                validity_hours=24,
                limitations="Applies to all indoor residential rooms regardless of ambient AQI.",
                rule_id="RULE_FAM_GEN_001",
                timestamp=now_dt,
            )
        )
        today_priorities.append(
            "Extinguish indoor incense, dhoop, and mosquito coils; run kitchen exhaust."
        )

        # Dynamic ventilation guidance based on verified ambient PM2.5
        if pm25_val <= 60.0:  # Within CPCB 24-hr PM2.5 standard
            cards_by_group[TargetGroup.general_household.value].append(
                FamilyRecommendationCard(
                    id=str(uuid4()),
                    target_group=TargetGroup.general_household,
                    title="Natural Cross-Ventilation Flush",
                    action=(
                        "Open windows for a 15-20 minute cross-ventilation pulse while outdoor "
                        "particulate concentrations remain within satisfactory limits, then "
                        "re-latch and resume indoor HEPA filtration."
                    ),
                    reason=(
                        "When ambient air is within acceptable thresholds, short ventilation "
                        "pulses effectively dilute accumulated indoor carbon dioxide, humidity, "
                        "and volatile organics."
                    ),
                    trigger_condition="Ambient PM2.5 <= 60 µg/m³ (Satisfactory/Good ambient air)",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="ASHRAE 62.2 / CPCB Air Quality Guidelines",
                    priority=FamilyPriority.routine,
                    validity_hours=8,
                    limitations="Close windows immediately if localized smoke or dust is observed.",
                    rule_id="RULE_FAM_GEN_002",
                    timestamp=now_dt,
                )
            )
            today_priorities.append(
                "Conduct a brief 15-minute window flush while ambient levels allow."
            )
        else:
            cards_by_group[TargetGroup.general_household.value].append(
                FamilyRecommendationCard(
                    id=str(uuid4()),
                    target_group=TargetGroup.general_household,
                    title="Maintain Sealed Envelope & Active HEPA Filtration",
                    action=(
                        "Keep all exterior windows and doors firmly latched; operate room air "
                        "purifiers continuously on medium/high speed."
                    ),
                    reason=(
                        "Ambient particulate concentration exceeds safe limits. Outdoor air "
                        "infiltration will rapidly degrade indoor air quality if opened."
                    ),
                    trigger_condition="Ambient PM2.5 > 60 µg/m³ (Elevated ambient pollution)",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="CPCB NAQI Advisory / EPA Residential Air Cleaners Guide",
                    priority=(
                        FamilyPriority.urgent
                        if pm25_val > PM25_THRESHOLD_ELEVATED_RISK
                        else FamilyPriority.high
                    ),
                    validity_hours=12,
                    limitations="Ensure purifier CADR is sized adequately for room volume.",
                    rule_id="RULE_FAM_GEN_003",
                    timestamp=now_dt,
                )
            )
            today_priorities.append(
                "Keep windows latched; run certified HEPA purifiers in occupied living rooms."
            )

        # ----------------------------------------------------------------------
        # 2. Children Precautionary Guidance (if household has children)
        # ----------------------------------------------------------------------
        if members.children > 0:
            if pm25_val > PM25_THRESHOLD_MODERATE:
                child_prio = (
                    FamilyPriority.urgent
                    if (pm25_val > PM25_THRESHOLD_VERY_POOR or conservative_mode)
                    else FamilyPriority.high
                )
                cards_by_group[TargetGroup.children.value].append(
                    FamilyRecommendationCard(
                        id=str(uuid4()),
                        target_group=TargetGroup.children,
                        title="Reduce Vigorous Outdoor Play & School Yard Sports",
                        action=(
                            "Coordinate with schools and caregivers to move aerobic sports and "
                            "physical training indoors; avoid outdoor play during morning and dusk."
                        ),
                        reason=(
                            "Children have higher minute ventilation rates per unit body mass "
                            "and predominantly mouth-breathe during exercise, depositing fine "
                            "particles deep into developing pulmonary alveoli."
                        ),
                        trigger_condition="Ambient PM2.5 > 60 µg/m³ (Moderate/Poor+ ambient air)",
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference=(
                            "Indian Academy of Pediatrics (IAP) Advisory on Pediatric Air "
                            "Pollution / WHO Child Health Guidance"
                        ),
                        priority=child_prio,
                        validity_hours=12,
                        limitations=(
                            "Focuses on vigorous cardiovascular exertion; light indoor activities "
                            "are completely encouraged."
                        ),
                        rule_id="RULE_FAM_CHD_001",
                        timestamp=now_dt,
                    )
                )
                today_priorities.append(
                    "Shift children's outdoor sports and high-exertion play indoors today."
                )

            if pm25_val > PM25_THRESHOLD_VERY_POOR:
                cards_by_group[TargetGroup.children.value].append(
                    FamilyRecommendationCard(
                        id=str(uuid4()),
                        target_group=TargetGroup.children,
                        title="Certified Child-Sized Respirator for School Commute",
                        action=(
                            "Equip children with snug-fitting, certified BIS IS 9473 FFP2 or "
                            "N95 pediatric respirators during bus stop waiting and walking "
                            "commutes; ensure the nose clip is adjusted without air gaps."
                        ),
                        reason=(
                            "Cloth handkerchiefs and loose surgical masks offer less than 20% "
                            "fractional filtration for submicron PM2.5. Certified particulate "
                            "respirators provide tested >94% filtration when properly sealed."
                        ),
                        trigger_condition="Ambient PM2.5 > 120 µg/m³ (Poor/Very Poor ambient air)",
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference=(
                            "AIIMS Dept of Pediatrics / Bureau of Indian Standards BIS IS 9473"
                        ),
                        priority=FamilyPriority.urgent,
                        validity_hours=12,
                        limitations=(
                            "Respirators require an airtight perimeter seal to function; do "
                            "not use on infants under 2 years of age without pediatrician "
                            "oversight."
                        ),
                        rule_id="RULE_FAM_CHD_002",
                        timestamp=now_dt,
                    )
                )
                today_priorities.append(
                    "Ensure certified BIS IS 9473 masks are worn during children's commute."
                )

        # ----------------------------------------------------------------------
        # 3. Older Adults Precautionary Guidance (if household has older adults)
        # ----------------------------------------------------------------------
        if members.older_adults > 0:
            if pm25_val > PM25_THRESHOLD_MODERATE:
                senior_prio = (
                    FamilyPriority.urgent
                    if (pm25_val > PM25_THRESHOLD_VERY_POOR or conservative_mode)
                    else FamilyPriority.high
                )
                cards_by_group[TargetGroup.older_adults.value].append(
                    FamilyRecommendationCard(
                        id=str(uuid4()),
                        target_group=TargetGroup.older_adults,
                        title="Reschedule Morning Walks Away from Surface Inversions",
                        action=(
                            "Postpone morning walks (6:00 AM - 8:30 AM) to the afternoon "
                            "(12:00 PM - 3:30 PM), or practice gentle walking and yoga in a "
                            "HEPA-filtered indoor hallway."
                        ),
                        reason=(
                            "Early morning winter air traps traffic and surface smoke under a "
                            "dense ground inversion layer. Inhaling peak particulate "
                            "concentrations induces acute cardiovascular and pulmonary "
                            "stress in senior residents."
                        ),
                        trigger_condition="Ambient PM2.5 > 60 µg/m³ (Elevated pollution)",
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference="Indian Chest Society / CPCB NAQI Health Risk Advisories",
                        priority=senior_prio,
                        validity_hours=12,
                        limitations=(
                            "Applies specifically to outdoor exercise. Safe indoor mobility "
                            "remains vital."
                        ),
                        rule_id="RULE_FAM_ELD_001",
                        timestamp=now_dt,
                    )
                )
                today_priorities.append(
                    "Shift senior morning walks to the afternoon or a HEPA-filtered indoor area."
                )

            if pm25_val > PM25_THRESHOLD_VERY_POOR:
                cards_by_group[TargetGroup.older_adults.value].append(
                    FamilyRecommendationCard(
                        id=str(uuid4()),
                        target_group=TargetGroup.older_adults,
                        title="Continuous Bedroom Filtration & Hydration",
                        action=(
                            "Run bedroom air purifier continuously on whisper/auto mode during "
                            "rest; maintain warm fluid intake to preserve respiratory airway "
                            "ciliary clearance."
                        ),
                        reason=(
                            "Prolonged exposure to dry winter smog diminishes upper airway ciliary "
                            "motility and escalates nocturnal airway resistance."
                        ),
                        trigger_condition="Ambient PM2.5 > 120 µg/m³ (Very Poor air quality)",
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference="MoHFW Winter Smog Advisory for Geriatric Populations",
                        priority=FamilyPriority.high,
                        validity_hours=16,
                        limitations="Direct purifier clean air stream away from direct face draft.",
                        rule_id="RULE_FAM_ELD_002",
                        timestamp=now_dt,
                    )
                )
                today_priorities.append(
                    "Maintain continuous bedroom HEPA filtration and hydration for older adults."
                )

        # ----------------------------------------------------------------------
        # 4. Adults Commute & Workout Guidance
        # ----------------------------------------------------------------------
        if members.adults > 0 and pm25_val > PM25_THRESHOLD_POOR:
            cards_by_group[TargetGroup.adults.value].append(
                FamilyRecommendationCard(
                    id=str(uuid4()),
                    target_group=TargetGroup.adults,
                    title="Protected Commute & Cabin Air Recirculation",
                    action=(
                        "Switch vehicle HVAC ventilation to internal recirculation mode; avoid "
                        "open two-wheeler commutes where Delhi Metro or AC bus options exist."
                    ),
                    reason=(
                        "Arterial road corridors exhibit substantially elevated black carbon and "
                        "PM2.5 plumes compared to ambient background monitoring stations."
                    ),
                    trigger_condition="Ambient PM2.5 > 90 µg/m³",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="CPCB / ARAI Vehicular Exposure Research",
                    priority=FamilyPriority.high,
                    validity_hours=12,
                    limitations="Recirculation should be refreshed periodically on long drives.",
                    rule_id="RULE_FAM_ADL_001",
                    timestamp=now_dt,
                )
            )

        # Re-order priorities if conservative mode is active to place sensitive warnings first
        if conservative_mode:
            today_priorities.sort(
                key=lambda p: 0 if ("children" in p.lower() or "senior" in p.lower()) else 1
            )

        # Deduplicate today_priorities
        unique_priorities = list(dict.fromkeys(today_priorities))

        sources = [
            "Central Pollution Control Board (CPCB) NAQI Guidelines",
            "Indian Academy of Pediatrics (IAP) Environmental Health Advisory",
            "Indian Chest Society / MoHFW National Guidelines",
            "Bureau of Indian Standards BIS IS 9473 Particulate Respirator Standard",
            "WHO Indoor Air Quality Guidelines",
        ]

        return FamilyProtectionSummary(
            household_id=household_id,
            generated_at=now_dt,
            aqi=current_aqi,
            aqi_category=aqi_category,
            pm25=pm25_val,
            dominant_pollutant=dominant_pol,
            active_member_groups=active_groups,
            conservative_guidance_active=conservative_mode,
            today_priorities=unique_priorities,
            group_recommendations=cards_by_group,
            source_refs=sources,
            disclaimer=STANDARD_FAMILY_DISCLAIMER,
        )

    async def update_family_preferences(
        self,
        user: AuthenticatedUser,
        token: str,
        member_groups: MemberGroups | None,
        conservative_guidance: bool | None,
        requested_hid: str | None = None,
    ) -> dict[str, Any]:
        """Update household demographic members and conservative guidance preference."""
        household_id = await self._resolve_household_id(user, token, requested_hid)
        updated_fields: list[str] = []

        pref_updates: dict[str, Any] = {}
        if member_groups is not None:
            pref_updates["member_groups"] = {
                "adults": member_groups.adults,
                "children": member_groups.children,
                "older_adults": member_groups.older_adults,
            }
            updated_fields.append("member_groups")

        if conservative_guidance is not None:
            pref_updates["conservative_guidance"] = conservative_guidance
            updated_fields.append("conservative_guidance")

        if pref_updates:
            await self._db.request(
                "PATCH",
                "household_preferences",
                token,
                params={"household_id": f"eq.{household_id}"},
                json=pref_updates,
            )

        return {
            "status": "success",
            "household_id": str(household_id),
            "updated_fields": updated_fields,
        }

    async def list_family_recommendations(
        self,
        user: AuthenticatedUser,
        token: str,
        target_group: TargetGroup | None = None,
        priority: FamilyPriority | None = None,
        requested_hid: str | None = None,
    ) -> list[FamilyRecommendationCard]:
        """Alias for listing family recommendation cards matching endpoint signature."""
        return await self.list_recommendation_cards(
            user, token, target_group=target_group, priority=priority, requested_hid=requested_hid
        )

    async def list_recommendation_cards(
        self,
        user: AuthenticatedUser,
        token: str,
        target_group: TargetGroup | None = None,
        priority: FamilyPriority | None = None,
        requested_hid: str | None = None,
    ) -> list[FamilyRecommendationCard]:
        """Fetch and filter active family recommendation cards."""
        summary = await self.get_family_protection(user, token, requested_hid)
        all_cards: list[FamilyRecommendationCard] = []

        for group_key, cards in summary.group_recommendations.items():
            if target_group is not None and group_key != target_group.value:
                continue
            all_cards.extend(cards)

        if priority is not None:
            all_cards = [c for c in all_cards if c.priority == priority]

        return all_cards
