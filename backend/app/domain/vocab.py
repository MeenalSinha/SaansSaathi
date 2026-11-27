"""Controlled vocabularies. The single source of truth; the frontend reads them via
``GET /api/v1/meta/options`` rather than duplicating them."""

from __future__ import annotations

from enum import StrEnum


class CommuteMode(StrEnum):
    WALKING = "walking"
    CYCLING = "cycling"
    PUBLIC_BUS = "public_bus"
    METRO_RAIL = "metro_rail"
    AUTO_OR_E_RICKSHAW = "auto_or_e_rickshaw"
    RIDE_HAILING = "ride_hailing"
    CAR = "car"
    TWO_WHEELER = "two_wheeler"
    OTHER = "other"


PRIVATE_VEHICLE_MODES = frozenset({CommuteMode.CAR, CommuteMode.TWO_WHEELER})


class VehicleType(StrEnum):
    HATCHBACK = "hatchback"
    SEDAN = "sedan"
    SUV = "suv"
    SCOOTER = "scooter"
    MOTORCYCLE = "motorcycle"
    OTHER = "other"


class FuelType(StrEnum):
    PETROL = "petrol"
    DIESEL = "diesel"
    CNG = "cng"
    ELECTRIC = "electric"
    HYBRID = "hybrid"


class OtherActivity(StrEnum):
    OUTDOOR_PLAY = "outdoor_play"
    WALKING_FOR_LEISURE = "walking_for_leisure"
    OUTDOOR_WORK = "outdoor_work"
    MARKET_VISITS = "market_visits"
    COMMUNITY_OR_RELIGIOUS_VISITS = "community_or_religious_visits"


class PrecisionLevel(StrEnum):
    LOCALITY = "locality"
    COARSE_COORDINATES = "coarse_coordinates"


class DistanceUnit(StrEnum):
    KM = "km"
    MI = "mi"


class TemperatureUnit(StrEnum):
    CELSIUS = "celsius"
    FAHRENHEIT = "fahrenheit"


class MemberRole(StrEnum):
    OWNER = "owner"
    ADULT_MEMBER = "adult_member"
