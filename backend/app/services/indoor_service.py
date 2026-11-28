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
    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_repo: HouseholdRepository,
    ) -> None:
        self._settings = settings
        self._db = db
        self._household_repo = household_repo

    @staticmethod
    def calculate_cadr(req: EstimateCADRRequest) -> EstimateCADRResponse:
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
            "CADR calculation based on AHAM AC-1 and EPA clean air delivery guidelines. "
            "Severe winter pollution in Delhi NCR warrants a minimum of 4.0-5.0 Air Changes "
            "per Hour (ACH) in sealed rooms to maintain safe indoor particulate concentrations."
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
        if req.purifier_cadr_cmh is not None:
            patch_payload["purifier_cadr_cmh"] = req.purifier_cadr_cmh
        if req.notes is not None:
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
        return [
            SourceControlGuidance(
                id="GUIDE_SC_001",
                title="Eliminate Indoor Incense, Dhoop & Mosquito Coils",
                category="combustion",
                budget_tier=BudgetTier.no_cost,
                impact_summary=(
                    "Burning 1 mosquito coil produces particulate emissions equivalent to 75-137 "
                    "cigarettes. Incense (agarbatti) produces heavy polycyclic "
                    "aromatic hydrocarbons."
                ),
                action_steps=[
                    "Stop burning incense, camphor, and dhoop in enclosed living areas.",
                    "Replace combustion mosquito coils with plug-in liquid vaporizers or bed nets.",
                    "Keep puja areas in naturally ventilated balconies or semi-open courtyards.",
                ],
                scientific_evidence=(
                    "Liu et al. (2003) & CPCB Indoor Air Quality Study: mosquito coil smoke "
                    "generates severe PM2.5 concentrations exceeding 500 µg/m³ within 30 "
                    "minutes in closed rooms."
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
                    "WHO Household Air Pollution Guidelines: unvented cooking with oils and gas "
                    "causes indoor PM2.5 to exceed outdoor levels during preparation hours."
                ),
                applicable_rooms=[RoomType.kitchen],
            ),
            SourceControlGuidance(
                id="GUIDE_SC_003",
                title="Adopt Damp Dusting and Wet Mopping Over Dry Brooms",
                category="cleaning",
                budget_tier=BudgetTier.no_cost,
                impact_summary=(
                    "Traditional dry sweeping (jhadu) resuspends coarse dust, silica, and heavy "
                    "metals back into the human breathing zone."
                ),
                action_steps=[
                    "Replace dry brooms with microfiber damp flat mops.",
                    "Wipe tabletops, window sills, and bookshelves with damp cloths.",
                    "Perform wet mopping twice daily during winter high-smog periods.",
                ],
                scientific_evidence=(
                    "Ferro et al. (2004): Resuspension of indoor dust from dry sweeping increases "
                    "personal particulate exposure by up to 300% for 2 hours post-cleaning."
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
                    "Drafty window channels allow outdoor winter smog to continuously infiltrate "
                    "closed living spaces."
                ),
                action_steps=[
                    "Apply self-adhesive silicone weatherstripping around window sash frames.",
                    "Place door draft-stoppers at the bottom of main entrance doors.",
                    "Seal AC conduit and pipe wall penetrations with silicone sealant.",
                ],
                scientific_evidence=(
                    "Lawrence Berkeley National Laboratory (LBNL): Air sealing window perimeters "
                    "reduces ambient particulate infiltration rates by 40% to 60%."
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
                title="Deploy Certified True HEPA H13/H14 Air Purifier",
                category="filtration",
                budget_tier=BudgetTier.higher_cost,
                impact_summary=(
                    "Certified True HEPA filters capture 99.97% of airborne particles down to "
                    "0.3 microns, including winter PM2.5, pollen, and soot."
                ),
                action_steps=[
                    "Match purifier CADR (m³/h) to room volume multiplied by 5 ACH.",
                    "Position purifier at least 30 cm away from walls and obstructions.",
                    "Operate continuously on medium/auto setting with doors and windows closed.",
                ],
                scientific_evidence=(
                    "AHAM AC-1 Standard & Harvard T.H. Chan School of Public Health: 5 ACH of "
                    "HEPA filtration reduces indoor steady-state particle concentrations by > 90%."
                ),
                applicable_rooms=[
                    RoomType.bedroom,
                    RoomType.living_room,
                    RoomType.children_room,
                    RoomType.home_office,
                ],
            ),
        ]
