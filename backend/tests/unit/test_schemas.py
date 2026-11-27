import uuid
from typing import Any

import pytest
from app.core.config import Settings
from app.core.exceptions import ValidationFailedError
from app.schemas.household import CommuteIn, HouseholdCreate, HouseholdProfileIn, LocationIn
from app.services.household_rules import enforce_limits
from app.services.households import compute_completion
from pydantic import ValidationError


def location(**kw: Any) -> dict[str, Any]:
    base = {
        "label": "Test Locality",
        "city": "Test City",
        "country_code": "in",
        "latitude": 28.5,
        "longitude": 77.3,
        "confirmed": True,
    }
    return {**base, **kw}


def profile(**kw: Any) -> dict[str, Any]:
    base: dict[str, Any] = {"member_groups": {"adults": 2}, "preferred_language": "en"}
    return {**base, **kw}


def test_location_requires_confirmation_and_normalises() -> None:
    assert LocationIn.model_validate(location()).country_code == "IN"
    with pytest.raises(ValidationError):
        LocationIn.model_validate(location(confirmed=False))
    with pytest.raises(ValidationError):
        LocationIn.model_validate({k: v for k, v in location().items() if k != "confirmed"})


@pytest.mark.parametrize(
    "bad",
    [
        {"latitude": 95.0},
        {"longitude": -181.0},
        {"longitude": None},
        {"latitude": None, "longitude": None, "precision_level": "coarse_coordinates"},
        {"country_code": "I1"},
    ],
)
def test_location_rejects_invalid(bad: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        LocationIn.model_validate(location(**bad))


def test_location_without_coordinates_is_allowed_for_manual_entry() -> None:
    loc = LocationIn.model_validate(location(latitude=None, longitude=None))
    assert loc.latitude is None


def test_member_groups_require_an_adult() -> None:
    with pytest.raises(ValidationError):
        HouseholdProfileIn.model_validate(profile(member_groups={"adults": 0, "children": 2}))


def test_extra_fields_forbidden_so_identities_cannot_be_smuggled() -> None:
    with pytest.raises(ValidationError):
        HouseholdProfileIn.model_validate(
            profile(member_groups={"adults": 1, "child_names": ["x"]})
        )
    with pytest.raises(ValidationError):
        HouseholdProfileIn.model_validate(profile(user_id=str(uuid.uuid4())))


def test_commute_vehicle_fields_only_for_private_vehicles() -> None:
    base = {"mode": "metro_rail", "distance_km_one_way": 10, "trips_per_week": 10}
    with pytest.raises(ValidationError):
        CommuteIn.model_validate({**base, "fuel_type": "petrol"})
    ok = CommuteIn.model_validate(
        {**base, "mode": "car", "fuel_type": "cng", "vehicle_type": "sedan"}
    )
    assert ok.occupancy_persons == 1


@pytest.mark.parametrize(
    "field,value", [("distance_km_one_way", -1), ("trips_per_week", -2), ("occupancy_persons", 0)]
)
def test_commute_rejects_negative_values(field: str, value: float) -> None:
    data: dict[str, Any] = {
        "mode": "car",
        "distance_km_one_way": 5,
        "trips_per_week": 5,
        field: value,
    }
    with pytest.raises(ValidationError):
        CommuteIn.model_validate(data)


def test_create_requires_client_request_id_and_location() -> None:
    with pytest.raises(ValidationError):
        HouseholdCreate.model_validate(profile(location=location()))
    with pytest.raises(ValidationError):
        HouseholdCreate.model_validate(profile(client_request_id=str(uuid.uuid4())))


def test_other_activities_deduplicated() -> None:
    p = HouseholdProfileIn.model_validate(
        profile(activity_preferences={"other": ["outdoor_play", "outdoor_play"]})
    )
    assert p.activity_preferences.other == ["outdoor_play"]


def test_limits_enforced_from_settings() -> None:
    s = Settings(_env_file=None, max_household_size=4, max_monthly_budget_inr=1000)
    p = HouseholdProfileIn.model_validate(
        profile(
            member_groups={"adults": 3, "children": 2},
            monthly_budget_inr=5000,
            preferred_language="hi",
        )
    )
    with pytest.raises(ValidationFailedError) as info:
        enforce_limits(p, s)
    fields = {d["field"] for d in info.value.details}
    assert fields == {"member_groups", "monthly_budget_inr"}


def test_unsupported_language_rejected() -> None:
    s = Settings(_env_file=None, supported_languages="en", default_language="en")
    p = HouseholdProfileIn.model_validate(profile(preferred_language="hi"))
    with pytest.raises(ValidationFailedError):
        enforce_limits(p, s)


def test_completion_is_derived_from_real_data() -> None:
    from app.schemas.household import ActivityPreferences

    empty = compute_completion(
        {
            "activity_preferences": ActivityPreferences(),
            "location": None,
            "commute": None,
            "monthly_budget_inr": None,
        }
    )
    assert empty.percent == 20 and "location" in empty.missing
    full = compute_completion(
        {
            "activity_preferences": ActivityPreferences(grocery_trips=True),
            "location": object(),
            "commute": object(),
            "monthly_budget_inr": 0,
        }
    )
    assert full.percent == 100 and full.missing == []
