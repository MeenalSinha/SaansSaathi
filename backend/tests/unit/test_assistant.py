from __future__ import annotations

from unittest.mock import MagicMock

import httpx
import pytest
from app.core.config import Settings
from app.domain.assistant.contracts import (
    STANDARD_MEDICAL_DISCLAIMER,
    AssistantMessagePayload,
    SafetyCategory,
)
from app.services.assistant_service import AssistantService


@pytest.fixture
def mock_service() -> AssistantService:
    settings = Settings()
    db = MagicMock()
    hh_service = MagicMock()
    hh_repo = MagicMock()
    env_service = MagicMock()
    planner_service = MagicMock()
    indoor_service = MagicMock()
    engine = MagicMock()
    http_client = httpx.AsyncClient()

    return AssistantService(
        settings,
        db,
        hh_service,
        hh_repo,
        env_service,
        planner_service,
        indoor_service,
        engine,
        http_client,
    )


def test_tool_estimate_room_cadr(mock_service: AssistantService) -> None:
    res = mock_service.tool_estimate_room_cadr(
        length_m=4.0, width_m=3.5, height_m=3.0, target_ach=5.0, purifier_cadr=250.0
    )
    assert res["volume_m3"] == 42.0
    assert res["recommended_cadr_cmh"] == 210.0
    assert res["effective_ach"] == pytest.approx(5.95, rel=1e-2)
    assert res["adequacy"] == "adequate"


def test_tool_compare_exposure_scenarios(mock_service: AssistantService) -> None:
    # 4 hours outdoor at 200 ug/m3 vs indoor filtered
    res = mock_service.tool_compare_exposure_scenarios(
        duration_hours=4.0, ambient_pm25=200.0, has_purifier=True
    )
    assert res["outdoor_exposure_proxy"] == 800.0
    assert res["indoor_exposure_proxy"] == 160.0
    assert res["saved_exposure_proxy"] == 640.0
    assert res["protection_pct"] == 80.0


def test_payload_schema_compliance() -> None:
    payload = AssistantMessagePayload(
        answer="Keep windows closed during morning smog.",
        source_refs=["CPCB Station Data"],
        limitations=["Localized microclimate effects may vary."],
        follow_up_needed=False,
        safety_category=SafetyCategory.general_environmental_guidance,
        tool_calls_executed=["get_environment_summary"],
        medical_disclaimer=STANDARD_MEDICAL_DISCLAIMER,
    )
    data = payload.model_dump(mode="json")
    assert "answer" in data
    assert "source_refs" in data
    assert "limitations" in data
    assert "safety_category" in data
    assert data["safety_category"] == "general_environmental_guidance"
