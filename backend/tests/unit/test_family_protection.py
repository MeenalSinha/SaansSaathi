from __future__ import annotations

from datetime import datetime
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.domain.family.contracts import (
    FamilyPriority,
    FamilyProtectionSummary,
    FamilyRecommendationCard,
    TargetGroup,
)
from app.domain.vocab import DistanceUnit, MemberRole, PrecisionLevel, TemperatureUnit
from app.schemas.environment import (
    AQISummary,
    DataFreshness,
    EnvironmentalSummaryResponse,
    PollutantCard,
)
from app.schemas.household import (
    ActivityPreferences,
    HouseholdOut,
    LocationOut,
    MemberGroups,
    ProfileCompletion,
    UnitPreferences,
)
from app.services.decision_engine import DecisionEngine
from app.services.family_service import FamilyProtectionService


def test_family_recommendation_card_schema() -> None:
    now = datetime.now(ZoneInfo("Asia/Kolkata"))
    card = FamilyRecommendationCard(
        id="card-123",
        target_group=TargetGroup.children,
        title="Reduce Vigorous Outdoor Sports",
        action="Shift football practice indoors today.",
        reason="Children breathe more air per kg body mass, increasing alveolar deposition.",
        trigger_condition="PM2.5 > 60 µg/m³",
        current_metric_summary="Current PM2.5: 85 µg/m³",
        forecast_trend="worsening_evening",
        source_reference="Indian Academy of Pediatrics (IAP)",
        priority=FamilyPriority.high,
        validity_hours=12,
        limitations="Light outdoor walking remains permitted.",
        rule_id="RULE_FAM_CHD_001",
        timestamp=now,
    )
    assert card.target_group == TargetGroup.children
    assert card.priority == FamilyPriority.high
    assert card.validity_hours == 12


def test_member_groups_validation() -> None:
    mg = MemberGroups(adults=2, children=2, older_adults=1)
    assert mg.total == 5
    assert mg.adults == 2
    assert mg.children == 2
    assert mg.older_adults == 1


def test_family_protection_summary_contract() -> None:
    now = datetime.now(ZoneInfo("Asia/Kolkata"))
    summary = FamilyProtectionSummary(
        household_id="a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d",  # type: ignore[arg-type]
        generated_at=now,
        aqi=220,
        aqi_category="Poor",
        pm25=135.0,
        dominant_pollutant="PM2.5",
        active_member_groups={"adults": 2, "children": 1, "older_adults": 1},
        conservative_guidance_active=True,
        today_priorities=[
            "Extinguish indoor incense, dhoop, and mosquito coils.",
            "Shift children's outdoor sports indoors.",
            "Shift senior morning walks to midday.",
        ],
        group_recommendations={
            "general_household": [],
            "children": [],
            "older_adults": [],
            "adults": [],
        },
        source_refs=["CPCB NAQI Guidelines", "IAP Air Pollution Advisory"],
        disclaimer="Non-clinical guidance.",
    )
    assert summary.aqi == 220
    assert summary.conservative_guidance_active is True
    assert len(summary.today_priorities) == 3


@pytest.mark.anyio
async def test_missing_pm25_does_not_substitute_fabricated_value() -> None:
    """Verify that when real-time PM2.5 is unavailable (None), no fabricated 50.0 is used."""
    settings = Settings()
    db = MagicMock()
    hh_service = MagicMock()
    hh_repo = MagicMock()
    env_service = MagicMock()
    decision_engine = DecisionEngine()

    hid = uuid4()
    user = AuthenticatedUser(id=uuid4(), email="family@test.com", access_token="token")

    hh_mock = HouseholdOut(
        id=hid,
        display_name="Test Household",
        timezone="Asia/Kolkata",
        role=MemberRole.OWNER,
        created_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        updated_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        member_groups=MemberGroups(adults=2, children=1, older_adults=1),
        activity_preferences=ActivityPreferences(),
        monthly_budget_inr=5000,
        preferred_language="en",
        unit_preferences=UnitPreferences(
            temperature=TemperatureUnit.CELSIUS, distance=DistanceUnit.KM
        ),
        commute=None,
        location=LocationOut(
            id=uuid4(),
            label="Home",
            locality="Sector 62",
            city="Noida",
            region="Uttar Pradesh",
            country_code="IN",
            latitude_rounded=28.62,
            longitude_rounded=77.36,
            precision_level=PrecisionLevel.LOCALITY,
            is_primary=True,
            updated_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        ),
        completion=ProfileCompletion(percent=100, completed=[], missing=[]),
    )

    hh_service.get_household = AsyncMock(return_value=hh_mock)
    db.request = AsyncMock(return_value=[{"conservative_guidance": False}])

    summary_mock = EnvironmentalSummaryResponse(
        city="Noida",
        aqi=AQISummary(aqi=150, category="Moderate", dominant_pollutant="PM10"),
        pollutants=[
            PollutantCard(
                key="pm10",
                display_name="PM10",
                value=150.0,
                unit="µg/m³",
                category="Moderate",
                source="cpcb",
                sub_index=150,
            )
        ],
        weather=None,
        freshness=DataFreshness(),
    )
    env_service.get_summary = AsyncMock(return_value=summary_mock)
    env_service.get_forecast = AsyncMock(return_value=([], None))

    service = FamilyProtectionService(
        settings, db, hh_service, hh_repo, env_service, decision_engine
    )
    result = await service.get_family_protection(user, "token", str(hid))

    # PM2.5 MUST be None, not 50.0!
    assert result.pm25 is None
    # Prioritizes honest insufficient data message
    assert any("temporarily unavailable" in p for p in result.today_priorities)
    # Children and older adult outdoor exertion recommendations requiring PM2.5 are suppressed
    assert len(result.group_recommendations[TargetGroup.children.value]) == 0
    assert len(result.group_recommendations[TargetGroup.older_adults.value]) == 0
    # Core baseline indoor source control is preserved
    gen_cards = result.group_recommendations[TargetGroup.general_household.value]
    assert len(gen_cards) == 1
    assert "Indoor Source Control" in gen_cards[0].title
    assert "unavailable" in gen_cards[0].current_metric_summary


@pytest.mark.anyio
async def test_zero_pm25_preserved_as_valid_measurement() -> None:
    """Verify that a valid zero reading (0.0) is not treated as missing and recommends natural ventilation."""
    settings = Settings()
    db = MagicMock()
    hh_service = MagicMock()
    hh_repo = MagicMock()
    env_service = MagicMock()
    decision_engine = DecisionEngine()

    hid = uuid4()
    user = AuthenticatedUser(id=uuid4(), email="clean@test.com", access_token="token")

    hh_mock = HouseholdOut(
        id=hid,
        display_name="Clean Air Household",
        timezone="Asia/Kolkata",
        role=MemberRole.OWNER,
        created_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        updated_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        member_groups=MemberGroups(adults=2, children=1, older_adults=1),
        activity_preferences=ActivityPreferences(),
        monthly_budget_inr=5000,
        preferred_language="en",
        unit_preferences=UnitPreferences(
            temperature=TemperatureUnit.CELSIUS, distance=DistanceUnit.KM
        ),
        commute=None,
        location=LocationOut(
            id=uuid4(),
            label="Home",
            locality="Sector 62",
            city="Noida",
            region="Uttar Pradesh",
            country_code="IN",
            latitude_rounded=28.62,
            longitude_rounded=77.36,
            precision_level=PrecisionLevel.LOCALITY,
            is_primary=True,
            updated_at=datetime.now(ZoneInfo("Asia/Kolkata")),
        ),
        completion=ProfileCompletion(percent=100, completed=[], missing=[]),
    )

    hh_service.get_household = AsyncMock(return_value=hh_mock)
    db.request = AsyncMock(return_value=[{"conservative_guidance": False}])

    summary_mock = EnvironmentalSummaryResponse(
        city="Noida",
        aqi=AQISummary(aqi=10, category="Good", dominant_pollutant="PM2.5"),
        pollutants=[
            PollutantCard(
                key="pm2_5",
                display_name="PM2.5",
                value=0.0,
                unit="µg/m³",
                category="Good",
                source="cpcb",
                sub_index=10,
            )
        ],
        weather=None,
        freshness=DataFreshness(),
    )
    env_service.get_summary = AsyncMock(return_value=summary_mock)
    env_service.get_forecast = AsyncMock(return_value=([], None))

    service = FamilyProtectionService(
        settings, db, hh_service, hh_repo, env_service, decision_engine
    )
    result = await service.get_family_protection(user, "token", str(hid))

    assert result.pm25 == 0.0
    gen_cards = result.group_recommendations[TargetGroup.general_household.value]
    # In clean air (<= 60 µg/m³), natural ventilation flush is recommended
    assert any("Natural Cross-Ventilation Flush" in c.title for c in gen_cards)
