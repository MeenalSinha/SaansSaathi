from datetime import date, datetime, time
from enum import StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class NotificationChannel(StrEnum):
    IN_APP = "in_app"
    EMAIL = "email"
    PUSH = "push"


class NotificationEventType(StrEnum):
    SEVERE_SPIKE = "severe_spike"
    MORNING_BRIEFING = "morning_briefing"
    EVENING_SUMMARY = "evening_summary"
    VENTILATION_WINDOW = "ventilation_window"
    COMMUNITY_ALERT = "community_alert"
    WEEKLY_DIGEST = "weekly_digest"


class NotificationSeverity(StrEnum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class MinSeverityLevel(StrEnum):
    MODERATE = "moderate"
    POOR = "poor"
    VERY_POOR = "very_poor"
    SEVERE = "severe"


class NotificationPreferencesDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    household_id: UUID
    email_enabled: bool = True
    in_app_enabled: bool = True
    morning_briefing_time: time = time(7, 30)
    evening_briefing_time: time = time(19, 30)
    quiet_hours_start: time = time(22, 0)
    quiet_hours_end: time = time(7, 0)
    allow_severe_overrides: bool = True
    min_severity_level: MinSeverityLevel = MinSeverityLevel.POOR
    updated_at: datetime


class UpdateNotificationPreferencesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email_enabled: bool | None = None
    in_app_enabled: bool | None = None
    morning_briefing_time: time | None = None
    evening_briefing_time: time | None = None
    quiet_hours_start: time | None = None
    quiet_hours_end: time | None = None
    allow_severe_overrides: bool | None = None
    min_severity_level: MinSeverityLevel | None = None


class NotificationEventDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    household_id: UUID
    user_id: UUID | None = None
    channel: NotificationChannel = NotificationChannel.IN_APP
    event_type: NotificationEventType
    title: str = Field(min_length=3, max_length=150)
    body: str = Field(min_length=5, max_length=1000)
    severity: NotificationSeverity = NotificationSeverity.INFO
    read: bool = False
    created_at: datetime


class WeeklyReportDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    household_id: UUID
    week_start_date: date
    week_end_date: date
    summary_metrics: dict[str, Any]
    highlights: list[str]
    created_at: datetime


class GenerateWeeklyReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    household_id: UUID
    week_start_date: date
