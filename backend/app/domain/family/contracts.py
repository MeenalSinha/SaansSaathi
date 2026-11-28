"""Domain contracts for Phase 11: Family Protection Intelligence.

Provides coarse group-based precautionary guidance (children, older adults, adults,
general household) without collecting individual medical diagnoses or child identities.
"""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from app.schemas.household import MemberGroups
from pydantic import BaseModel, ConfigDict, Field


class TargetGroup(StrEnum):
    children = "children"
    older_adults = "older_adults"
    adults = "adults"
    general_household = "general_household"


class FamilyPriority(StrEnum):
    urgent = "urgent"
    high = "high"
    routine = "routine"


class FamilyRecommendationCard(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    target_group: TargetGroup
    title: str
    action: str
    reason: str
    trigger_condition: str
    current_metric_summary: str
    forecast_trend: str
    source_reference: str
    priority: FamilyPriority
    validity_hours: int = Field(ge=1, le=48)
    limitations: str
    rule_id: str
    timestamp: datetime


class FamilyPreferencesUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    member_groups: MemberGroups | None = None
    conservative_guidance: bool | None = None


class FamilyProtectionSummary(BaseModel):
    model_config = ConfigDict(extra="forbid")

    household_id: UUID
    generated_at: datetime
    aqi: int | None
    aqi_category: str | None
    pm25: float | None
    dominant_pollutant: str | None
    active_member_groups: dict[str, int]
    conservative_guidance_active: bool
    today_priorities: list[str]
    group_recommendations: dict[str, list[FamilyRecommendationCard]]
    source_refs: list[str]
    disclaimer: str
