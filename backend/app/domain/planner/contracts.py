"""Domain contracts and schemas for Phase 7: AI-Powered Daily Routine Planner."""

from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ActivityType(StrEnum):
    morning_exercise = "morning_exercise"
    evening_exercise = "evening_exercise"
    work_commute = "work_commute"
    school_commute = "school_commute"
    grocery_trips = "grocery_trips"
    ventilation = "ventilation"
    outdoor_activity = "outdoor_activity"
    other = "other"


class PlanStatus(StrEnum):
    draft = "draft"
    active = "active"
    superseded = "superseded"
    expired = "expired"


class ActionStatus(StrEnum):
    recommended = "recommended"
    accepted = "accepted"
    dismissed = "dismissed"
    completed = "completed"
    rescheduled = "rescheduled"


class ActivityItemDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    daily_plan_id: str
    activity_type: ActivityType
    title: str
    description: str
    original_time: datetime | None = None
    suggested_start: datetime
    suggested_end: datetime
    forecast_pm25: float | None = None
    forecast_aqi_category: str | None = None
    reason: str
    action_status: ActionStatus = ActionStatus.recommended
    rule_id: str | None = None
    created_at: datetime
    updated_at: datetime


class DailyPlanDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    household_id: str
    plan_date: date
    status: PlanStatus
    summary: str
    activities: list[ActivityItemDomain]
    forecast_snapshot: dict[str, Any]
    input_context_hash: str
    created_at: datetime
    updated_at: datetime


class CreatePlanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_date: date | None = Field(
        default=None, description="Plan date (YYYY-MM-DD). Defaults to today in Asia/Kolkata."
    )
    household_id: str | None = Field(
        default=None, description="Optional explicit household ID (must match caller membership)."
    )


class UpdateActivityStatusRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    action_status: ActionStatus
    suggested_start: datetime | None = Field(
        default=None, description="Required when action_status is 'rescheduled'."
    )
    suggested_end: datetime | None = Field(
        default=None, description="Required when action_status is 'rescheduled'."
    )
    note: str | None = Field(
        default=None, max_length=500, description="Optional explanation or user note."
    )

    @model_validator(mode="after")
    def validate_reschedule_times(self) -> UpdateActivityStatusRequest:
        if self.action_status == ActionStatus.rescheduled:
            if not self.suggested_start or not self.suggested_end:
                raise ValueError("suggested_start and suggested_end are required when rescheduling")
            if self.suggested_end < self.suggested_start:
                raise ValueError("suggested_end cannot be earlier than suggested_start")
        return self
