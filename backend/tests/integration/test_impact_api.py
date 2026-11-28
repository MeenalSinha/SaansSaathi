from __future__ import annotations

from collections.abc import Callable

import httpx
from app.domain.impact.contracts import TransportMode

USER = "8a1c7a0e-aaaa-4aaa-8aaa-aaaaaaaaaaaa"


async def test_impact_endpoints_require_auth(client: httpx.AsyncClient) -> None:
    resp1 = await client.get("/api/v1/impact/factors")
    assert resp1.status_code == 401

    resp2 = await client.post("/api/v1/impact/commute", json={})
    assert resp2.status_code == 401

    resp3 = await client.post("/api/v1/impact/exposure-proxy", json={})
    assert resp3.status_code == 401


async def test_calculate_exposure_proxy_endpoint(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "segments": [
            {"environment": "outdoor", "duration_hours": 3.0, "pm25_ug_m3": 200.0},
            {"environment": "indoor_hepa", "duration_hours": 9.0, "pm25_ug_m3": 25.0},
        ],
        "comparison_segments": [
            {"environment": "outdoor_baseline", "duration_hours": 12.0, "pm25_ug_m3": 200.0},
        ],
    }
    resp = await client.post("/api/v1/impact/exposure-proxy", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()

    # 3*200 + 9*25 = 600 + 225 = 825 ug.h/m3 over 12h -> TWA = 68.8 ug/m3
    assert data["total_exposure_proxy"] == 825.0
    assert data["total_hours"] == 12.0
    assert data["time_weighted_average_pm25"] == 68.8
    assert data["comparison_exposure_proxy"] == 2400.0
    assert data["saved_exposure_proxy"] == 1575.0
    assert data["saved_exposure_pct"] == 65.6
    assert "environmental exposure-time proxy" in data["disclaimer"]


async def test_compare_commute_modes_endpoint(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "distance_km": 20.0,
        "trips_per_week": 10,
        "baseline_mode": "car_diesel",
        "alternative_mode": "metro_rail",
        "weeks_per_year": 50,
    }
    resp = await client.post("/api/v1/impact/commute", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()

    # 20 * 10 * 50 = 10000 km
    assert data["annual_distance_km"] == 10000.0
    assert data["baseline_mode"] == "car_diesel"
    assert data["alternative_mode"] == "metro_rail"
    # Diesel (155) - Metro (14.2) = 140.8 g/km * 10000 / 1000 = 1408 kg CO2
    assert data["annual_co2_avoided_kg"] == 1408.0
    # Diesel (0.045) - Metro (0.0005) = 0.0445 * 10000 = 445 g PM2.5
    assert data["annual_pm25_avoided_g"] == 445.0
    # Cost: 7.8 - 2.5 = 5.3 * 10000 = 53000 INR
    assert data["annual_cost_savings_inr"] == 53000.0
    assert data["in_transit_exposure_reduction_pct"] is None
    assert "in_transit_note" in data


async def test_list_emission_factors_endpoint(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    token = make_token(USER)
    headers = {"Authorization": f"Bearer {token}"}
    resp = await client.get("/api/v1/impact/factors", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) == 11
    modes = [f["mode"] for f in data]
    assert TransportMode.metro_rail in modes
    assert TransportMode.bus_electric in modes
