"""Dependency injection providers for FastAPI route handlers.

Encapsulates application state access, client caching, database adapters, and
domain service instantiation with clear lifecycle and dependency wiring.
"""

from __future__ import annotations

from typing import Annotated

import httpx
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings
from app.core.exceptions import AuthenticationError, NotConfiguredError
from app.core.security import AuthenticatedUser, JwksCache, verify_access_token
from app.integrations.cpcb.client import CPCBClient
from app.integrations.geocoding import GeocodingClient
from app.integrations.open_meteo.air_quality import OpenMeteoAirQualityClient
from app.integrations.open_meteo.weather import OpenMeteoWeatherClient
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository
from app.services.account import AccountService
from app.services.assistant_service import AssistantService
from app.services.community_service import CommunityService
from app.services.daily_planner import DailyPlannerService
from app.services.decision_engine import DecisionEngine
from app.services.environmental_cache import EnvironmentalCache
from app.services.environmental_service import EnvironmentalService
from app.services.family_service import FamilyProtectionService
from app.services.households import HouseholdService
from app.services.impact_service import ImpactService
from app.services.indoor_service import IndoorService
from app.services.locations import LocationService, SlidingWindowLimiter
from app.services.notification_service import NotificationService
from app.services.privacy_service import PrivacyService
from app.services.weekly_report_service import WeeklyReportService

bearer_scheme = HTTPBearer(auto_error=False, description="Supabase access token (JWT)")


def get_settings_dep(request: Request) -> Settings:
    """Retrieve application settings from application state."""
    settings: Settings = request.app.state.settings
    return settings


def get_http_client(request: Request) -> httpx.AsyncClient:
    """Retrieve shared HTTPX asynchronous client from application state."""
    client: httpx.AsyncClient = request.app.state.http_client
    return client


SettingsDep = Annotated[Settings, Depends(get_settings_dep)]
HttpClientDep = Annotated[httpx.AsyncClient, Depends(get_http_client)]


async def get_current_user(
    request: Request,
    settings: SettingsDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> AuthenticatedUser:
    """Validate Bearer JWT against JWKS and extract verified user identity."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise AuthenticationError()
    jwks: JwksCache | None = request.app.state.jwks
    return await verify_access_token(credentials.credentials, settings, _require(jwks))


def _require(jwks: JwksCache | None) -> JwksCache:
    """Ensure JWKS cache is loaded or raise service configuration error."""
    if jwks is None:
        raise NotConfiguredError("Authentication is not configured on the server.")
    return jwks


CurrentUser = Annotated[AuthenticatedUser, Depends(get_current_user)]


def get_supabase_rest(settings: SettingsDep, client: HttpClientDep) -> SupabaseRest:
    """Build a Supabase REST API gateway client."""
    return SupabaseRest(settings, client)


SupabaseRestDep = Annotated[SupabaseRest, Depends(get_supabase_rest)]


def get_household_repo(settings: SettingsDep, client: HttpClientDep) -> HouseholdRepository:
    """Instantiate a Household data access repository."""
    return HouseholdRepository(get_supabase_rest(settings, client))


def get_household_service(
    settings: SettingsDep, repo: Annotated[HouseholdRepository, Depends(get_household_repo)]
) -> HouseholdService:
    """Instantiate the primary Household domain service."""
    return HouseholdService(repo, settings)


def get_account_service(
    settings: SettingsDep,
    client: HttpClientDep,
    repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
) -> AccountService:
    """Instantiate the Account and identity lifecycle service."""
    return AccountService(repo, settings, client)


def get_location_service(
    request: Request, settings: SettingsDep, client: HttpClientDep
) -> LocationService:
    """Instantiate the Geocoding and Location discovery service with rate limiter."""
    limiter: SlidingWindowLimiter = request.app.state.geocoding_limiter
    return LocationService(GeocodingClient(settings, client), settings, limiter)


def get_environmental_cache(request: Request) -> EnvironmentalCache:
    """Retrieve environmental observations in-memory TTL cache."""
    cache: EnvironmentalCache = request.app.state.environmental_cache
    return cache


def get_environmental_service(
    request: Request,
    settings: SettingsDep,
    client: HttpClientDep,
) -> EnvironmentalService:
    """Instantiate the unified CPCB + Open-Meteo environmental intelligence service."""
    cache = get_environmental_cache(request)
    cpcb = CPCBClient(settings, client)
    aq = OpenMeteoAirQualityClient(settings, client)
    weather = OpenMeteoWeatherClient(settings, client)
    return EnvironmentalService(settings, cpcb, aq, weather, cache)


EnvironmentalServiceDep = Annotated[EnvironmentalService, Depends(get_environmental_service)]


def get_decision_engine(request: Request) -> DecisionEngine:
    """Retrieve deterministic rules decision engine from application state."""
    engine: DecisionEngine = request.app.state.decision_engine
    return engine


DecisionEngineDep = Annotated[DecisionEngine, Depends(get_decision_engine)]


def get_daily_planner_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
    household_service: Annotated[HouseholdService, Depends(get_household_service)],
    household_repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
    env_service: EnvironmentalServiceDep,
    engine: DecisionEngineDep,
) -> DailyPlannerService:
    """Instantiate the 24-hour routine exposure optimization planner service."""
    return DailyPlannerService(settings, db, household_service, household_repo, env_service, engine)


DailyPlannerServiceDep = Annotated[DailyPlannerService, Depends(get_daily_planner_service)]


def get_indoor_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
    household_repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
) -> IndoorService:
    """Instantiate the Room CADR and indoor air quality assistant service."""
    return IndoorService(settings, db, household_repo)


IndoorServiceDep = Annotated[IndoorService, Depends(get_indoor_service)]


def get_assistant_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
    household_service: Annotated[HouseholdService, Depends(get_household_service)],
    household_repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
    env_service: EnvironmentalServiceDep,
    planner_service: DailyPlannerServiceDep,
    indoor_service: IndoorServiceDep,
    engine: DecisionEngineDep,
    http_client: HttpClientDep,
) -> AssistantService:
    """Instantiate the Gemini contextual advisor with strict clinical guardrails."""
    return AssistantService(
        settings,
        db,
        household_service,
        household_repo,
        env_service,
        planner_service,
        indoor_service,
        engine,
        http_client,
    )


AssistantServiceDep = Annotated[AssistantService, Depends(get_assistant_service)]


def get_impact_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
    household_repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
) -> ImpactService:
    """Instantiate the Commute and modal shift environmental impact simulator."""
    return ImpactService(settings, db, household_repo)


ImpactServiceDep = Annotated[ImpactService, Depends(get_impact_service)]


def get_family_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
    household_service: Annotated[HouseholdService, Depends(get_household_service)],
    household_repo: Annotated[HouseholdRepository, Depends(get_household_repo)],
    env_service: EnvironmentalServiceDep,
    engine: DecisionEngineDep,
) -> FamilyProtectionService:
    """Instantiate the demographic vulnerability advisory service."""
    return FamilyProtectionService(
        settings,
        db,
        household_service,
        household_repo,
        env_service,
        engine,
    )


FamilyProtectionServiceDep = Annotated[FamilyProtectionService, Depends(get_family_service)]


def get_community_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
) -> CommunityService:
    """Instantiate the Hyperlocal community action and pollution reporting service."""
    return CommunityService(settings, db)


CommunityServiceDep = Annotated[CommunityService, Depends(get_community_service)]


def get_notification_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
) -> NotificationService:
    """Instantiate the notification delivery and quiet hours dispatch service."""
    return NotificationService(settings, db)


NotificationServiceDep = Annotated[NotificationService, Depends(get_notification_service)]


def get_weekly_report_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
) -> WeeklyReportService:
    """Instantiate the automated weekly progress and emissions report generator."""
    return WeeklyReportService(settings, db)


WeeklyReportServiceDep = Annotated[WeeklyReportService, Depends(get_weekly_report_service)]


def get_privacy_service(
    settings: SettingsDep,
    db: SupabaseRestDep,
) -> PrivacyService:
    """Instantiate the DPDP Act 2023 compliance, audit log, and data erasure service."""
    return PrivacyService(settings, db)


PrivacyServiceDep = Annotated[PrivacyService, Depends(get_privacy_service)]

__all__ = [
    "AccountService",
    "AssistantServiceDep",
    "CommunityServiceDep",
    "CurrentUser",
    "DailyPlannerServiceDep",
    "DecisionEngineDep",
    "EnvironmentalServiceDep",
    "FamilyProtectionServiceDep",
    "HttpClientDep",
    "ImpactServiceDep",
    "IndoorServiceDep",
    "NotificationServiceDep",
    "PrivacyServiceDep",
    "SettingsDep",
    "SupabaseRestDep",
    "WeeklyReportServiceDep",
    "bearer_scheme",
    "get_account_service",
    "get_assistant_service",
    "get_community_service",
    "get_current_user",
    "get_daily_planner_service",
    "get_decision_engine",
    "get_environmental_cache",
    "get_environmental_service",
    "get_family_service",
    "get_household_repo",
    "get_household_service",
    "get_http_client",
    "get_impact_service",
    "get_indoor_service",
    "get_location_service",
    "get_notification_service",
    "get_privacy_service",
    "get_settings_dep",
    "get_supabase_rest",
    "get_weekly_report_service",
]
