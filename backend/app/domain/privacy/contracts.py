"""Domain contracts for DPDP Act 2023 / GDPR Privacy, Consent, Data Export & Erasure (Phase 15)."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ConsentType(StrEnum):
    TERMS_OF_SERVICE = "terms_of_service"
    PRIVACY_POLICY = "privacy_policy"
    ENVIRONMENTAL_RESEARCH = "environmental_research"
    COMMUNITY_VISIBILITY = "community_visibility"


class PrivacyRequestType(StrEnum):
    EXPORT = "export"
    ERASURE = "erasure"


class PrivacyRequestStatus(StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    REJECTED = "rejected"


class ConsentRecordDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    user_id: UUID
    consent_type: ConsentType
    granted: bool
    ip_coarse: str | None = None
    user_agent: str | None = None
    created_at: datetime
    revoked_at: datetime | None = None


class RecordConsentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent_type: ConsentType
    granted: bool
    ip_coarse: str | None = Field(default=None, max_length=50)
    user_agent: str | None = Field(default=None, max_length=250)


class PrivacyRequestDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    user_id: UUID
    request_type: PrivacyRequestType
    status: PrivacyRequestStatus
    data_payload: dict[str, Any] | None = None
    created_at: datetime
    completed_at: datetime | None = None


class CreatePrivacyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_type: PrivacyRequestType


class UserDataExportDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: UUID
    exported_at: datetime
    households: list[dict[str, Any]] = Field(default_factory=list)
    memberships: list[dict[str, Any]] = Field(default_factory=list)
    saved_locations: list[dict[str, Any]] = Field(default_factory=list)
    commute_profiles: list[dict[str, Any]] = Field(default_factory=list)
    room_profiles: list[dict[str, Any]] = Field(default_factory=list)
    daily_plans: list[dict[str, Any]] = Field(default_factory=list)
    activity_events: list[dict[str, Any]] = Field(default_factory=list)
    impact_estimates: list[dict[str, Any]] = Field(default_factory=list)
    community_reports: list[dict[str, Any]] = Field(default_factory=list)
    initiative_participations: list[dict[str, Any]] = Field(default_factory=list)
    notification_preferences: list[dict[str, Any]] = Field(default_factory=list)
    notifications: list[dict[str, Any]] = Field(default_factory=list)
    consents: list[dict[str, Any]] = Field(default_factory=list)
    privacy_requests: list[dict[str, Any]] = Field(default_factory=list)
