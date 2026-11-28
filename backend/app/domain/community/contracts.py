from datetime import date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ReportCategory(StrEnum):
    SMOKE_PLUME = "smoke_plume"
    WASTE_BURNING = "waste_burning"
    CONSTRUCTION_DUST = "construction_dust"
    ROAD_DUST = "road_dust"
    BIOMASS_BURNING = "biomass_burning"
    INDUSTRIAL_EMISSION = "industrial_emission"
    OTHER = "other"


class ReportStatus(StrEnum):
    PENDING_REVIEW = "pending_review"
    APPROVED = "approved"
    FLAGGED = "flagged"
    REJECTED = "rejected"


class ReportSeverity(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    SEVERE = "severe"


class CommunityRole(StrEnum):
    MEMBER = "member"
    MODERATOR = "moderator"
    ADMIN = "admin"


class InitiativeStatus(StrEnum):
    UPCOMING = "upcoming"
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class InitiativeActionType(StrEnum):
    CARPOOL = "carpool"
    TREE_CANOPY_WASH = "tree_canopy_wash"
    ANTI_IDLING = "anti_idling"
    CYCLOTHON = "cyclothon"
    CLEAN_COOKING_ADVOCACY = "clean_cooking_advocacy"
    OTHER = "other"


class ParticipationStatus(StrEnum):
    PLEDGED = "pledged"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class CommunityGroupDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    name: str = Field(min_length=3, max_length=120)
    slug: str = Field(min_length=3, max_length=120)
    description: str
    city: str = "Delhi NCR"
    locality: str
    created_by: UUID | None = None
    created_at: datetime
    updated_at: datetime
    member_count: int = 0


class CommunityMembershipDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    group_id: UUID
    user_id: UUID
    household_id: UUID | None = None
    role: CommunityRole = CommunityRole.MEMBER
    joined_at: datetime


class CommunityReportDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    group_id: UUID
    user_id: UUID
    household_id: UUID | None = None
    category: ReportCategory
    coarse_locality: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=10, max_length=1000)
    status: ReportStatus = ReportStatus.PENDING_REVIEW
    severity: ReportSeverity = ReportSeverity.MEDIUM
    created_at: datetime
    updated_at: datetime


class CreateReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    group_id: UUID
    household_id: UUID | None = None
    category: ReportCategory
    coarse_locality: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=10, max_length=1000)
    severity: ReportSeverity = ReportSeverity.MEDIUM


class ModerateReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    action: str = Field(pattern="^(approve|reject|flag)$")
    reason: str | None = Field(default=None, max_length=500)


class CommunityInitiativeDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    group_id: UUID
    title: str = Field(min_length=5, max_length=150)
    description: str = Field(min_length=10, max_length=2000)
    target_date: date
    status: InitiativeStatus = InitiativeStatus.UPCOMING
    action_type: InitiativeActionType
    created_by: UUID | None = None
    created_at: datetime
    pledge_count: int = 0
    user_pledged: bool = False


class CreateInitiativeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    group_id: UUID
    title: str = Field(min_length=5, max_length=150)
    description: str = Field(min_length=10, max_length=2000)
    target_date: date
    action_type: InitiativeActionType


class InitiativeParticipationDomain(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    initiative_id: UUID
    user_id: UUID
    household_id: UUID | None = None
    status: ParticipationStatus = ParticipationStatus.PLEDGED
    created_at: datetime


class PledgeInitiativeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    initiative_id: UUID
    household_id: UUID | None = None


class CommunityDashboardSummary(BaseModel):
    model_config = ConfigDict(extra="forbid")

    group: CommunityGroupDomain
    current_user_role: CommunityRole | None = None
    member_count: int
    pending_reports_count: int
    recent_approved_reports: list[CommunityReportDomain]
    active_initiatives: list[CommunityInitiativeDomain]
