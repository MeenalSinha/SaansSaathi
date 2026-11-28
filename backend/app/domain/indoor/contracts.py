"""Domain contracts and schemas for Phase 8: Indoor Air Quality Assistant."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class RoomType(StrEnum):
    bedroom = "bedroom"
    living_room = "living_room"
    children_room = "children_room"
    kitchen = "kitchen"
    home_office = "home_office"
    other = "other"


class BudgetTier(StrEnum):
    no_cost = "no_cost"
    affordable = "affordable"
    higher_cost = "higher_cost"


class PurifierAdequacy(StrEnum):
    adequate = "adequate"
    marginal = "marginal"
    undersized = "undersized"
    not_specified = "not_specified"


class RoomProfileDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    household_id: str
    name: str
    room_type: RoomType
    length_m: float
    width_m: float
    height_m: float
    target_ach: float
    purifier_cadr_cmh: float | None = None
    volume_m3: float
    recommended_cadr_cmh: float
    recommended_cadr_cfm: float
    effective_ach: float | None = None
    adequacy: PurifierAdequacy = PurifierAdequacy.not_specified
    notes: str | None = None
    created_at: datetime
    updated_at: datetime


class CreateRoomRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    room_type: RoomType = RoomType.bedroom
    length_m: float = Field(gt=0, le=50, description="Room length in meters")
    width_m: float = Field(gt=0, le=50, description="Room width in meters")
    height_m: float = Field(gt=0, le=15, description="Room ceiling height in meters")
    target_ach: float = Field(default=5.0, ge=1.0, le=20.0, description="Target air changes/hour")
    purifier_cadr_cmh: float | None = Field(
        default=None, ge=0, le=5000, description="Rated CADR in m³/h"
    )
    notes: str | None = Field(default=None, max_length=500)


class UpdateRoomRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    room_type: RoomType | None = None
    length_m: float | None = Field(default=None, gt=0, le=50)
    width_m: float | None = Field(default=None, gt=0, le=50)
    height_m: float | None = Field(default=None, gt=0, le=15)
    target_ach: float | None = Field(default=None, ge=1.0, le=20.0)
    purifier_cadr_cmh: float | None = Field(default=None, ge=0, le=5000)
    notes: str | None = Field(default=None, max_length=500)


class EstimateCADRRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    length_m: float = Field(gt=0, le=50)
    width_m: float = Field(gt=0, le=50)
    height_m: float = Field(gt=0, le=15)
    target_ach: float = Field(default=5.0, ge=1.0, le=20.0)
    purifier_cadr_cmh: float | None = Field(default=None, ge=0, le=5000)


class EstimateCADRResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    volume_m3: float
    target_ach: float
    recommended_cadr_cmh: float
    recommended_cadr_cfm: float
    effective_ach: float | None = None
    adequacy: PurifierAdequacy = PurifierAdequacy.not_specified
    methodology: str


class SourceControlGuidance(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    title: str
    category: str
    budget_tier: BudgetTier
    impact_summary: str
    action_steps: list[str]
    scientific_evidence: str
    applicable_rooms: list[RoomType]
