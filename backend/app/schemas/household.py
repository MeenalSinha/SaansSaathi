"""Household request/response schemas. Structural validation lives here; configurable
limits (household size, budget, distance...) are enforced in ``services.household_rules``."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.domain.vocab import (
    PRIVATE_VEHICLE_MODES,
    CommuteMode,
    DistanceUnit,
    FuelType,
    MemberRole,
    OtherActivity,
    PrecisionLevel,
    TemperatureUnit,
    VehicleType,
)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class MemberGroups(Strict):
    adults: int = Field(ge=1, le=100)
    children: int = Field(0, ge=0, le=100)
    older_adults: int = Field(0, ge=0, le=100)

    @property
    def total(self) -> int:
        return self.adults + self.children + self.older_adults


class ActivityPreferences(Strict):
    morning_exercise: bool = False
    evening_exercise: bool = False
    work_commute: bool = False
    school_commute: bool = False
    grocery_trips: bool = False
    other: list[OtherActivity] = Field(default_factory=list, max_length=len(OtherActivity))

    @field_validator("other")
    @classmethod
    def _unique(cls, value: list[OtherActivity]) -> list[OtherActivity]:
        return list(dict.fromkeys(value))

    @property
    def any_selected(self) -> bool:
        return any(
            [
                self.morning_exercise,
                self.evening_exercise,
                self.work_commute,
                self.school_commute,
                self.grocery_trips,
                bool(self.other),
            ]
        )


class UnitPreferences(Strict):
    distance: DistanceUnit = DistanceUnit.KM
    temperature: TemperatureUnit = TemperatureUnit.CELSIUS


class CommuteIn(Strict):
    mode: CommuteMode
    distance_km_one_way: float = Field(ge=0)
    trips_per_week: float = Field(ge=0)
    vehicle_type: VehicleType | None = None
    fuel_type: FuelType | None = None
    occupancy_persons: int = Field(1, ge=1, le=12)

    @model_validator(mode="after")
    def _vehicle_fields(self) -> CommuteIn:
        if self.mode not in PRIVATE_VEHICLE_MODES and (self.vehicle_type or self.fuel_type):
            raise ValueError("vehicle type and fuel type apply only to car or two-wheeler commutes")
        return self


class LocationIn(Strict):
    label: str = Field(min_length=1, max_length=80)
    locality: str | None = Field(None, max_length=120)
    city: str = Field(min_length=1, max_length=120)
    region: str | None = Field(None, max_length=120)
    country_code: str = Field(min_length=2, max_length=2)
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    precision_level: PrecisionLevel = PrecisionLevel.LOCALITY
    confirmed: Literal[True]

    @field_validator("country_code")
    @classmethod
    def _upper(cls, value: str) -> str:
        if not value.isalpha():
            raise ValueError("country_code must be an ISO 3166-1 alpha-2 code")
        return value.upper()

    @field_validator("locality", "region", mode="before")
    @classmethod
    def _blank(cls, value: object) -> object:
        return None if isinstance(value, str) and not value.strip() else value

    @model_validator(mode="after")
    def _coords(self) -> LocationIn:
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        if self.precision_level == PrecisionLevel.COARSE_COORDINATES and self.latitude is None:
            raise ValueError("coordinates are required for coarse_coordinates precision")
        return self


class HouseholdProfileIn(Strict):
    display_name: str | None = Field(None, max_length=80)
    member_groups: MemberGroups
    activity_preferences: ActivityPreferences = Field(default_factory=ActivityPreferences)
    monthly_budget_inr: int | None = Field(None, ge=0)
    preferred_language: str = Field(min_length=2, max_length=5)
    unit_preferences: UnitPreferences = Field(default_factory=UnitPreferences)
    commute: CommuteIn | None = None
    location: LocationIn | None = None
    conservative_guidance: bool = False

    @field_validator("display_name", mode="before")
    @classmethod
    def _blank_name(cls, value: object) -> object:
        return None if isinstance(value, str) and not value.strip() else value


class HouseholdCreate(HouseholdProfileIn):
    client_request_id: UUID
    location: LocationIn  # required during onboarding


class HouseholdUpdate(HouseholdProfileIn):
    pass


class CommuteOut(CommuteIn):
    model_config = ConfigDict(extra="ignore")


class LocationOut(BaseModel):
    id: UUID
    label: str
    locality: str | None
    city: str
    region: str | None
    country_code: str
    latitude_rounded: float | None
    longitude_rounded: float | None
    precision_level: PrecisionLevel
    is_primary: bool
    updated_at: datetime


class ProfileCompletion(BaseModel):
    percent: int
    completed: list[str]
    missing: list[str]


class HouseholdOut(BaseModel):
    id: UUID
    display_name: str | None
    timezone: str
    role: MemberRole
    created_at: datetime
    updated_at: datetime
    member_groups: MemberGroups
    activity_preferences: ActivityPreferences
    monthly_budget_inr: int | None
    preferred_language: str
    unit_preferences: UnitPreferences
    commute: CommuteOut | None
    location: LocationOut | None
    completion: ProfileCompletion


class HouseholdSummary(BaseModel):
    id: UUID
    display_name: str | None
    role: MemberRole
    locality_label: str | None
    created_at: datetime
