from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from app.domain.family.contracts import (
    FamilyPriority,
    FamilyProtectionSummary,
    FamilyRecommendationCard,
    TargetGroup,
)
from app.schemas.household import MemberGroups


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
