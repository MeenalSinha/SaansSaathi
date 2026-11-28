from __future__ import annotations

import pytest
from app.domain.indoor.contracts import (
    EstimateCADRRequest,
    PurifierAdequacy,
)
from app.services.indoor_service import IndoorService


def test_calculate_cadr_standard_bedroom() -> None:
    # 4m x 3.5m x 3m = 42 m³
    # 5 ACH = 210 m³/h = ~123.6 CFM
    req = EstimateCADRRequest(length_m=4.0, width_m=3.5, height_m=3.0, target_ach=5.0)
    res = IndoorService.calculate_cadr(req)

    assert res.volume_m3 == 42.0
    assert res.recommended_cadr_cmh == 210.0
    assert res.recommended_cadr_cfm == pytest.approx(123.6, rel=1e-2)
    assert res.effective_ach is None
    assert res.adequacy == PurifierAdequacy.not_specified


def test_purifier_adequacy_evaluation() -> None:
    # Room volume: 50 m³, target 5 ACH -> 250 m³/h needed
    # Case 1: Purifier CADR = 300 m³/h -> 6.0 ACH -> Adequate
    res_adequate = IndoorService.calculate_cadr(
        EstimateCADRRequest(
            length_m=5.0, width_m=4.0, height_m=2.5, target_ach=5.0, purifier_cadr_cmh=300.0
        )
    )
    assert res_adequate.effective_ach == 6.0
    assert res_adequate.adequacy == PurifierAdequacy.adequate

    # Case 2: Purifier CADR = 200 m³/h -> 4.0 ACH (80% of 5) -> Marginal
    res_marginal = IndoorService.calculate_cadr(
        EstimateCADRRequest(
            length_m=5.0, width_m=4.0, height_m=2.5, target_ach=5.0, purifier_cadr_cmh=200.0
        )
    )
    assert res_marginal.effective_ach == 4.0
    assert res_marginal.adequacy == PurifierAdequacy.marginal

    # Case 3: Purifier CADR = 120 m³/h -> 2.4 ACH (48% of 5) -> Undersized
    res_undersized = IndoorService.calculate_cadr(
        EstimateCADRRequest(
            length_m=5.0, width_m=4.0, height_m=2.5, target_ach=5.0, purifier_cadr_cmh=120.0
        )
    )
    assert res_undersized.effective_ach == 2.4
    assert res_undersized.adequacy == PurifierAdequacy.undersized


def test_source_control_guidance_catalogue() -> None:
    guidance = IndoorService.get_source_control_guidance()
    assert len(guidance) >= 5

    categories = {g.category for g in guidance}
    assert "combustion" in categories
    assert "cooking" in categories
    assert "cleaning" in categories
    assert "filtration" in categories

    tiers = {g.budget_tier.value for g in guidance}
    assert "no_cost" in tiers
    assert "affordable" in tiers
    assert "higher_cost" in tiers
