"""Indoor Air Quality Assistant: CADR sizing, room profiles, and source-control catalogue."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.indoor.contracts import (
    BudgetTier,
    CreateRoomRequest,
    EstimateCADRRequest,
    EstimateCADRResponse,
    PurifierAdequacy,
    RoomProfileDomain,
    RoomType,
    SourceControlGuidance,
    UpdateRoomRequest,
)
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository

logger = logging.getLogger("app.indoor_service")

# 1 m³/h ≈ 0.588578 CFM
CMH_TO_CFM_FACTOR = 0.588578


class IndoorService:
    """Service providing room volume estimation, CADR sizing, and indoor air mitigation."""

    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_repo: HouseholdRepository,
    ) -> None:
        """Initialize the indoor air service with settings, database, and repository."""
        self._settings = settings
        self._db = db
        self._household_repo = household_repo

    @staticmethod
    def calculate_cadr(req: EstimateCADRRequest) -> EstimateCADRResponse:
        """Calculate required Clean Air Delivery Rate (CADR) from room dimensions and target ACH."""
        volume_m3 = round(req.length_m * req.width_m * req.height_m, 2)
        target_ach = req.target_ach
        cadr_cmh = round(volume_m3 * target_ach, 1)
        cadr_cfm = round(cadr_cmh * CMH_TO_CFM_FACTOR, 1)

        effective_ach: float | None = None
        adequacy = PurifierAdequacy.not_specified

        if req.purifier_cadr_cmh is not None and volume_m3 > 0:
            effective_ach = round(req.purifier_cadr_cmh / volume_m3, 2)
            if effective_ach >= target_ach * 0.95:
                adequacy = PurifierAdequacy.adequate
            elif effective_ach >= target_ach * 0.70:
                adequacy = PurifierAdequacy.marginal
            else:
                adequacy = PurifierAdequacy.undersized

        methodology = (
            "CADR calculation based on AHAM AC-1 clean air delivery rate methodology. "
            "Target ACH is set by the user; higher ACH values improve particle dilution rates "
            "in filtered rooms. 4.0-5.0 ACH is a commonly cited design target for residential "
            "air purification during severe outdoor pollution events (US EPA IAQ guidance, AHAM "
            "white papers); it is not a universal regulatory standard and actual results vary "
            "with filter condition, room leakage, fan speed, and device placement."
        )

        return EstimateCADRResponse(
            volume_m3=volume_m3,
            target_ach=target_ach,
            recommended_cadr_cmh=cadr_cmh,
            recommended_cadr_cfm=cadr_cfm,
            effective_ach=effective_ach,
            adequacy=adequacy,
            methodology=methodology,
        )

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

    def _build_room_domain(self, row: dict[str, Any]) -> RoomProfileDomain:
        length_m = float(row["length_m"])
        width_m = float(row["width_m"])
        height_m = float(row["height_m"])
        target_ach = float(row.get("target_ach", 5.0))
        purifier_cadr = (
            float(row["purifier_cadr_cmh"]) if row.get("purifier_cadr_cmh") is not None else None
        )

        calc = self.calculate_cadr(
            EstimateCADRRequest(
                length_m=length_m,
                width_m=width_m,
                height_m=height_m,
                target_ach=target_ach,
                purifier_cadr_cmh=purifier_cadr,
            )
        )

        return RoomProfileDomain(
            id=row["id"],
            household_id=row["household_id"],
            name=row["name"],
            room_type=RoomType(row["room_type"]),
            length_m=length_m,
            width_m=width_m,
            height_m=height_m,
            target_ach=target_ach,
            purifier_cadr_cmh=purifier_cadr,
            volume_m3=calc.volume_m3,
            recommended_cadr_cmh=calc.recommended_cadr_cmh,
            recommended_cadr_cfm=calc.recommended_cadr_cfm,
            effective_ach=calc.effective_ach,
            adequacy=calc.adequacy,
            notes=row.get("notes"),
            created_at=datetime.fromisoformat(row["created_at"]),
            updated_at=datetime.fromisoformat(row["updated_at"]),
        )

    async def list_rooms(
        self, user: AuthenticatedUser, token: str, explicit_household_id: str | None = None
    ) -> list[RoomProfileDomain]:
        household_id = await self._resolve_household_id(user, token, explicit_household_id)
        rows = await self._db.request(
            "GET",
            "room_profiles",
            token,
            params={"household_id": f"eq.{household_id}", "order": "created_at.asc"},
        )
        return [self._build_room_domain(r) for r in (rows or [])]

    async def create_room(
        self,
        user: AuthenticatedUser,
        token: str,
        req: CreateRoomRequest,
        explicit_household_id: str | None = None,
    ) -> RoomProfileDomain:
        household_id = await self._resolve_household_id(user, token, explicit_household_id)
        tz = ZoneInfo(self._settings.default_timezone)
        now_iso = datetime.now(tz).isoformat()
        room_id = str(uuid4())

        record = {
            "id": room_id,
            "household_id": str(household_id),
            "name": req.name,
            "room_type": req.room_type.value,
            "length_m": req.length_m,
            "width_m": req.width_m,
            "height_m": req.height_m,
            "target_ach": req.target_ach,
            "purifier_cadr_cmh": req.purifier_cadr_cmh,
            "notes": req.notes,
            "created_at": now_iso,
            "updated_at": now_iso,
        }

        rows = await self._db.request(
            "POST",
            "room_profiles",
            token,
            json=record,
            prefer="return=representation",
        )
        if not rows:
            raise ValidationFailedError("Failed to persist room profile.")
        return self._build_room_domain(rows[0])

    async def update_room(
        self,
        user: AuthenticatedUser,
        token: str,
        room_id: str,
        req: UpdateRoomRequest,
    ) -> RoomProfileDomain:
        tz = ZoneInfo(self._settings.default_timezone)
        now_iso = datetime.now(tz).isoformat()
        patch_payload: dict[str, Any] = {"updated_at": now_iso}

        if req.name is not None:
            patch_payload["name"] = req.name
        if req.room_type is not None:
            patch_payload["room_type"] = req.room_type.value
        if req.length_m is not None:
            patch_payload["length_m"] = req.length_m
        if req.width_m is not None:
            patch_payload["width_m"] = req.width_m
        if req.height_m is not None:
            patch_payload["height_m"] = req.height_m
        if req.target_ach is not None:
            patch_payload["target_ach"] = req.target_ach
        # Use model_fields_set to distinguish explicitly-sent None from omitted field.
        # This allows callers to explicitly clear purifier_cadr_cmh or notes by sending null.
        if "purifier_cadr_cmh" in req.model_fields_set:
            patch_payload["purifier_cadr_cmh"] = req.purifier_cadr_cmh
        if "notes" in req.model_fields_set:
            patch_payload["notes"] = req.notes

        rows = await self._db.request(
            "PATCH",
            "room_profiles",
            token,
            params={"id": f"eq.{room_id}"},
            json=patch_payload,
            prefer="return=representation",
        )
        if not rows:
            raise NotFoundError("Room profile not found or access denied.")
        return self._build_room_domain(rows[0])

    async def delete_room(self, user: AuthenticatedUser, token: str, room_id: str) -> None:
        rows = await self._db.request(
            "DELETE",
            "room_profiles",
            token,
            params={"id": f"eq.{room_id}"},
            prefer="return=representation",
        )
        if not rows:
            raise NotFoundError("Room profile not found or access denied.")

    @staticmethod
    def get_source_control_guidance() -> list[SourceControlGuidance]:
        """Return documented indoor source-control guidance.

        Scientific note (audit 2026-11-28, P8-BUG-001):
          All quantitative claims below are qualified with their source study and
          known limitations. Broad figures are not presented as universal regulatory
          limits.
        """
        return [
            SourceControlGuidance(
                id="GUIDE_SC_001",
                title="Eliminate Indoor Incense, Dhoop & Mosquito Coils",
                category="combustion",
                budget_tier=BudgetTier.no_cost,
                impact_summary=(
                    "Combustion of mosquito coils generates substantial indoor PM2.5. "
                    "Laboratory measurements show coil smoke can produce PM2.5 "
                    "concentrations in closed rooms that far exceed outdoor winter levels. "
                    "Incense (agarbatti) produces polycyclic aromatic hydrocarbons (PAH) "
                    "and PM2.5 during combustion."
                ),
                action_steps=[
                    "Stop burning incense, camphor, and dhoop in enclosed living areas.",
                    "Replace combustion mosquito coils with plug-in liquid vaporizers or bed nets.",
                    "Keep puja areas in naturally ventilated balconies or semi-open courtyards.",
                ],
                scientific_evidence=(
                    "Liu et al. (2003) 'Mosquito coil emissions and health implications' "
                    "(Environ Health Perspect 111:1454): coil smoke in a 30 m³ unventilated "
                    "chamber produced PM2.5 concentrations exceeding 500 µg/m³ within 30 min. "
                    "The cigarette-equivalent figure (75-137) refers to mass emissions per "
                    "burning time and applies to the specific coil formulations tested; "
                    "actual concentrations depend on room size and ventilation. "
                    "Limitation: laboratory conditions; Indian coil formulations may differ."
                ),
                applicable_rooms=[
                    RoomType.bedroom,
                    RoomType.living_room,
                    RoomType.children_room,
                ],
            ),
            SourceControlGuidance(
                id="GUIDE_SC_002",
                title="Enforce Kitchen Exhaust & Chimney Isolation",
                category="cooking",
                budget_tier=BudgetTier.no_cost,
                impact_summary=(
                    "High-temperature oil frying and tadka generate high concentrations of "
                    "ultrafine particles and acrolein."
                ),
                action_steps=[
                    "Turn on kitchen chimney or exhaust 1 min before lighting burner.",
                    "Keep kitchen door closed to prevent smoke migration to bedrooms.",
                    "Keep exhaust running on high for at least 5 minutes after cooking completes.",
                ],
                scientific_evidence=(
                    "WHO Household Air Pollution Guidelines (2014): unvented cooking with "
                    "solid fuels and oils causes indoor PM2.5 to substantially exceed outdoor "
                    "levels during cooking periods. Applies primarily to solid-fuel stoves; "
                    "LPG/piped-gas cooking produces lower but non-negligible particulate levels."
                ),
                applicable_rooms=[RoomType.kitchen],
            ),
            SourceControlGuidance(
                id="GUIDE_SC_003",
                title="Adopt Damp Dusting and Wet Mopping Over Dry Brooms",
                category="cleaning",
                budget_tier=BudgetTier.no_cost,
                impact_summary=(
                    "Traditional dry sweeping (jhadu) can resuspend settled coarse dust, "
                    "silica, and heavy metals into the breathing zone."
                ),
                action_steps=[
                    "Replace dry brooms with microfiber damp flat mops.",
                    "Wipe tabletops, window sills, and bookshelves with damp cloths.",
                    "Perform wet mopping during winter high-smog periods.",
                ],
                scientific_evidence=(
                    "Ferro et al. (2004) 'Resuspension of indoor particulate matter' "
                    "(Atmos Environ 38:3685): dry sweeping resuspended particles and "
                    "elevated personal exposure for up to 2 hours post-cleaning. "
                    "The 300% figure refers to coarse-particle (PM10) personal exposure "
                    "relative to background, not PM2.5; and was measured in a specific "
                    "US laboratory setting. Actual values depend on dust load and room type."
                ),
                applicable_rooms=[
                    RoomType.bedroom,
                    RoomType.living_room,
                    RoomType.children_room,
                    RoomType.home_office,
                ],
            ),
            SourceControlGuidance(
                id="GUIDE_SC_004",
                title="Install Foam Weatherstripping on Windows & Doors",
                category="filtration",
                budget_tier=BudgetTier.affordable,
                impact_summary=(
                    "Drafty window channels allow outdoor winter smog to continuously "
                    "infiltrate closed living spaces."
                ),
                action_steps=[
                    (
                        "Apply self-adhesive foam or silicone weatherstripping around"
                        " window sash frames."
                    ),
                    "Place door draft-stoppers at the bottom of main entrance doors.",
                    "Seal AC conduit and pipe wall penetrations with silicone sealant.",
                ],
                scientific_evidence=(
                    "LBNL research on residential air sealing has found that sealing "
                    "detectable air leakage pathways can meaningfully reduce infiltration "
                    "rates (Sherman & Dickerhoff 1998, LBNL-40889). The 40-60% reduction "
                    "figure is a range from multiple studies; actual results depend heavily "
                    "on existing airtightness, climate, and window construction type. "
                    "Limitation: most studies are for US/European construction; Indian "
                    "window and door designs may respond differently."
                ),
                applicable_rooms=[
                    RoomType.bedroom,
                    RoomType.living_room,
                    RoomType.children_room,
                    RoomType.home_office,
                ],
            ),
            SourceControlGuidance(
                id="GUIDE_SC_005",
                title="Deploy Certified HEPA Air Purifier (H13/H14 or AHAM-rated)",
                category="filtration",
                budget_tier=BudgetTier.higher_cost,
                impact_summary=(
                    "HEPA-grade filters capture fine particles including PM2.5 at high "
                    "efficiency. The Clean Air Delivery Rate (CADR) is the key performance "
                    "metric for sizing a purifier to your room."
                ),
                action_steps=[
                    "Match purifier CADR (m³/h) to room volume multiplied by your target ACH.",
                    "Position purifier at least 30 cm away from walls and obstructions.",
                    "Operate continuously on medium/auto setting with doors and windows closed.",
                ],
                scientific_evidence=(
                    "EN 1822 (European standard): H13 HEPA filters achieve ≥99.95% and "
                    "H14 achieve ≥99.995% particle capture efficiency at the most-penetrating "
                    "particle size (0.1-0.3 µm) under standardised test conditions. "
                    "AHAM AC-1 CADR tests measure particle removal in a specific 1008-ft³ "
                    "chamber and reflect a different metric from EN 1822 filter efficiency. "
                    "The >90% indoor concentration reduction figure at 5 ACH filtration "
                    "is consistent with published models (e.g. Chen & Zhao 2011, Build "
                    "Environ 46:2039) but actual performance depends on room airtightness, "
                    "filter condition, and occupant behaviour. "
                    "Limitation: do not conflate CADR ratings (AHAM AC-1) with EN 1822 "
                    "filter class designations — they measure different things."
                ),
                applicable_rooms=[
                    RoomType.bedroom,
                    RoomType.living_room,
                    RoomType.children_room,
                    RoomType.home_office,
                ],
            ),
        ]
