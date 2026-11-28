"""Family Protection Intelligence service.

Provides structured, coarse-group-based precautions for households (adults, children,
older adults, general household) without collecting individual child identities,
diagnoses, medications, or school names.
"""

from __future__ import annotations

import logging
from datetime import datetime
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
        city = loc.city if loc.city else "Delhi"

        summary = await self._env_service.get_summary(lat, lon, None, city, None)
        pm25_card = next((c for c in summary.pollutants if c.key in ("pm2_5", "pm25")), None)
        current_pm25 = pm25_card.value if pm25_card else None
        current_aqi = summary.aqi.aqi if summary.aqi else None
        aqi_category = summary.aqi.category if summary.aqi else "unknown"
        dominant_pol = summary.aqi.dominant_pollutant if summary.aqi else "PM2.5"

        # Determine forecast trend
        forecast_points, _ = await self._env_service.get_forecast(lat, lon)
        trend = "steady"
        if forecast_points and current_pm25 is not None:
            future_pm25s = [
                fp.value
                for fp in forecast_points
                if fp.pollutant.value in ("pm2_5", "pm25")
                and fp.value is not None
                and fp.valid_at > now_dt
                and fp.valid_at <= now_dt.replace(hour=min(23, now_dt.hour + 6))
            ]
            if future_pm25s:
                avg_future = sum(future_pm25s) / len(future_pm25s)
                if avg_future < current_pm25 * 0.85:
                    trend = "improving_afternoon"
                elif avg_future > current_pm25 * 1.15:
                    trend = "worsening_evening"

        # Build group-specific recommendation cards
        cards_by_group: dict[str, list[FamilyRecommendationCard]] = {
            TargetGroup.general_household.value: [],
            TargetGroup.children.value: [],
            TargetGroup.older_adults.value: [],
            TargetGroup.adults.value: [],
        }
        today_priorities: list[str] = []

        pm25_val = current_pm25 or 50.0  # reference baseline if sensor temporarily offline
        multiplier = 0.75 if conservative_mode else 1.0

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
                    "Indoor combustion sources emit fine particulates exceeding 500 µg/m³ in "
                    "closed rooms, severely multiplying baseline exposure for all family members."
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

        # Cross-ventilation pulse vs sealed mode
        if pm25_val <= (100.0 * multiplier):
            cards_by_group[TargetGroup.general_household.value].append(
                FamilyRecommendationCard(
                    id=str(uuid4()),
                    target_group=TargetGroup.general_household,
                    title="Midday Window Flush & Fresh Air Pulse",
                    action=(
                        "Conduct a brief 15-20 minute cross-ventilation pulse between 12:00 PM "
                        "and 2:30 PM, then re-latch windows and resume indoor HEPA filtration."
                    ),
                    reason=(
                        "Midday solar convection reaches diurnal minimum ambient pollution. "
                        "A short flush purges indoor CO2, moisture, and VOCs without "
                        "saturating rooms."
                    ),
                    trigger_condition=f"Midday ambient PM2.5 <= {100.0 * multiplier:.0f} µg/m³",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="ASHRAE 62.2 / CPCB Diurnal Atmospheric Dispersion Profile",
                    priority=FamilyPriority.routine,
                    validity_hours=8,
                    limitations=(
                        "Ventilate only during clear midday hours; close windows immediately if "
                        "roadside smoke is visible."
                    ),
                    rule_id="RULE_FAM_GEN_002",
                    timestamp=now_dt,
                )
            )
            today_priorities.append("Conduct a 15-minute midday window flush between 12-2 PM.")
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
                        "Ambient particulate concentration is severely elevated. Outdoor air "
                        "infiltration will rapidly exceed safe indoor air limits if opened."
                    ),
                    trigger_condition=f"Ambient PM2.5 > {100.0 * multiplier:.0f} µg/m³",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="CPCB NAQI Advisory / EPA Residential Air Cleaners Guide",
                    priority=FamilyPriority.urgent if pm25_val > 150 else FamilyPriority.high,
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
            if pm25_val > (60.0 * multiplier):
                prio = FamilyPriority.urgent if pm25_val > 120 else FamilyPriority.high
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
                        trigger_condition=(
                            f"Ambient PM2.5 > {60.0 * multiplier:.0f} µg/m³ (Moderate+)"
                        ),
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference=(
                            "Indian Academy of Pediatrics (IAP) Advisory on Pediatric Air "
                            "Pollution / WHO Child Health Guidance"
                        ),
                        priority=prio,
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

            if pm25_val > (120.0 * multiplier):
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
                        trigger_condition=(
                            f"Ambient PM2.5 > {120.0 * multiplier:.0f} µg/m³ (Poor/Very Poor)"
                        ),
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
            if pm25_val > (60.0 * multiplier):
                cards_by_group[TargetGroup.older_adults.value].append(
                    FamilyRecommendationCard(
                        id=str(uuid4()),
                        target_group=TargetGroup.older_adults,
                        title="Reschedule Morning Walks to Midday Convection Window",
                        action=(
                            "Postpone morning walks (6:00 AM - 8:30 AM) to midday (11:30 AM - "
                            "2:30 PM), or practice gentle walking and yoga in a HEPA-filtered "
                            "indoor hallway."
                        ),
                        reason=(
                            "Early morning winter air traps traffic and surface smoke under a "
                            "dense ground inversion layer. Inhaling peak particulate "
                            "concentrations induces acute cardiovascular and pulmonary "
                            "vasoconstriction in senior residents."
                        ),
                        trigger_condition=(
                            f"Morning inversion + Ambient PM2.5 > {60.0 * multiplier:.0f} µg/m³"
                        ),
                        current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                        forecast_trend=trend,
                        source_reference="Indian Chest Society / CPCB NAQI Health Risk Advisories",
                        priority=FamilyPriority.high if pm25_val < 150 else FamilyPriority.urgent,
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
                    "Shift senior morning walks to midday or a HEPA-filtered indoor area."
                )

            if pm25_val > (120.0 * multiplier):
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
                        trigger_condition=f"Ambient PM2.5 > {120.0 * multiplier:.0f} µg/m³",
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
        if members.adults > 0 and pm25_val > (90.0 * multiplier):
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
                        "Arterial road corridors exhibit up to 300% elevated black carbon and "
                        "PM2.5 plumes compared to ambient background monitoring stations."
                    ),
                    trigger_condition=f"Ambient PM2.5 > {90.0 * multiplier:.0f} µg/m³",
                    current_metric_summary=f"Current PM2.5: {pm25_val:.0f} µg/m³",
                    forecast_trend=trend,
                    source_reference="CPCB / ARAI Vehicular Exposure Research",
                    priority=FamilyPriority.high,
                    validity_hours=12,
                    limitations=(
                        "Recirculation should be refreshed periodically on multi-hour drives."
                    ),
                    rule_id="RULE_FAM_ADL_001",
                    timestamp=now_dt,
                )
            )

        # Deduplicate today_priorities
        unique_priorities = list(dict.fromkeys(today_priorities))

        sources = [
            "Central Pollution Control Board (CPCB) NAQI Guidelines",
            "Indian Academy of Pediatrics (IAP) Guidelines on Air Pollution",
            "Indian Chest Society / Ministry of Health & Family Welfare (MoHFW)",
            "World Health Organization (WHO) Global Air Quality Guidelines 2021",
        ]

        return FamilyProtectionSummary(
            household_id=household_id,
            generated_at=now_dt,
            aqi=current_aqi,
            aqi_category=aqi_category,
            pm25=current_pm25,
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
        member_groups: MemberGroups | None = None,
        conservative_guidance: bool | None = None,
        requested_hid: str | None = None,
    ) -> dict[str, Any]:
        """Update coarse member groups and/or conservative guidance setting."""
        household_id = await self._resolve_household_id(user, token, requested_hid)

        update_payload: dict[str, Any] = {}
        if member_groups is not None:
            update_payload["member_groups"] = member_groups.model_dump(mode="json")
        if conservative_guidance is not None:
            update_payload["conservative_guidance"] = conservative_guidance

        if not update_payload:
            raise ValidationFailedError("No preference updates provided.")

        await self._db.request(
            "PATCH",
            "household_preferences",
            token,
            params={"household_id": f"eq.{household_id}"},
            json=update_payload,
        )

        return {
            "status": "success",
            "household_id": str(household_id),
            "updated_fields": list(update_payload.keys()),
        }

    async def list_family_recommendations(
        self,
        user: AuthenticatedUser,
        token: str,
        target_group: TargetGroup | None = None,
        requested_hid: str | None = None,
    ) -> list[FamilyRecommendationCard]:
        """Return family recommendation cards, optionally filtered by target group."""
        summary = await self.get_family_protection(user, token, requested_hid)
        cards: list[FamilyRecommendationCard] = []
        for grp, grp_cards in summary.group_recommendations.items():
            if target_group is None or grp == target_group.value:
                cards.extend(grp_cards)
        return cards
