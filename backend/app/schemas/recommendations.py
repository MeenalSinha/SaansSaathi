from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.household import ActivityPreferences, MemberGroups


class RecommendationItem(BaseModel):
    """An individual deterministic health advisory action matched by the rules engine."""

    model_config = ConfigDict(extra="forbid")

    rule_id: str
    version: str
    title: str
    category: str
    priority: int
    urgency: str
    headline: str
    description: str
    actionable_steps: list[str]
    evidence_sources: list[str]
    limitations: str | None = None


class RecommendationEvaluationRequest(BaseModel):
    """Payload for evaluating protective recommendations for household or anonymous context."""

    model_config = ConfigDict(extra="forbid")

    household_id: UUID | None = None
    latitude: float | None = Field(None, ge=-90.0, le=90.0)
    longitude: float | None = Field(None, ge=-180.0, le=180.0)
    aqi: int | None = Field(None, ge=0, le=500)
    pm2_5: float | None = Field(None, ge=0)
    pm10: float | None = Field(None, ge=0)
    member_groups: MemberGroups | None = None
    activity_preferences: ActivityPreferences | None = None
    has_commute: bool | None = None
    monthly_budget_inr: int | None = Field(None, ge=0)


class RecommendationEvaluationResponse(BaseModel):
    """Output envelope holding tailored recommendations, methodology, and CPCB disclaimer."""

    model_config = ConfigDict(extra="forbid")

    household_id: UUID | None = None
    evaluated_at: datetime
    input_context_hash: str
    aqi_used: int | None
    aqi_category_used: str | None
    recommendations: list[RecommendationItem]
    rules_evaluated_count: int
    rules_matched_count: int
    methodology_version: str
    disclaimer: str
