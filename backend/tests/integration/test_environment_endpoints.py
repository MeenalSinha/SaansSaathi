from __future__ import annotations

import httpx
import respx

OM_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
OM_WEATHER_URL = "https://api.open-meteo.com/v1/forecast"


async def test_summary_missing_coordinates(client: httpx.AsyncClient) -> None:
    resp = await client.get("/api/v1/environment/summary")
    assert resp.status_code == 400
    assert "Latitude and longitude coordinates are required" in resp.json()["error"]["message"]


async def test_coverage_endpoint(client: httpx.AsyncClient) -> None:
    resp = await client.get(
        "/api/v1/environment/coverage",
        params={"latitude": 28.6139, "longitude": 77.2090, "city": "Delhi"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["city"] == "Delhi"
    assert data["has_nearby_station"] is True
    assert data["nearest_station_id"] is not None
    assert data["approximate_distance_km"] < 20.0
    assert data["forecast_available"] is True


async def test_summary_endpoint_with_open_meteo_mocks(
    client: httpx.AsyncClient, mock_api: respx.MockRouter
) -> None:
    mock_api.get(OM_AQ_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "hourly": {
                    "time": ["2026-11-27T12:00:00Z", "2026-11-27T13:00:00Z"],
                    "pm2_5": [45.2, 50.1],
                    "pm10": [85.0, 92.4],
                    "nitrogen_dioxide": [32.1, 35.0],
                    "sulphur_dioxide": [12.0, 14.5],
                    "carbon_monoxide": [450.0, 480.0],
                    "ozone": [25.0, 28.0],
                }
            },
        )
    )

    mock_api.get(OM_WEATHER_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "current": {
                    "temperature_2m": 24.5,
                    "relative_humidity_2m": 58.0,
                    "wind_speed_10m": 8.5,
                    "wind_direction_10m": 120.0,
                    "precipitation": 0.0,
                    "time": "2026-11-27T12:00:00Z",
                },
                "hourly": {
                    "time": ["2026-11-27T12:00:00Z", "2026-11-27T13:00:00Z"],
                    "temperature_2m": [24.5, 23.8],
                    "relative_humidity_2m": [58.0, 62.0],
                    "wind_speed_10m": [8.5, 7.2],
                    "wind_direction_10m": [120.0, 115.0],
                    "precipitation": [0.0, 0.0],
                },
            },
        )
    )

    resp = await client.get(
        "/api/v1/environment/summary",
        params={
            "latitude": 28.5355,
            "longitude": 77.3910,
            "locality": "Sector 62",
            "city": "Noida",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["city"] == "Noida"
    assert data["locality"] == "Sector 62"
    assert data["station"]["station_name"] is not None
    assert data["weather"] is not None
    assert data["weather"]["temperature_c"] == 24.5
    assert len(data["pollutants"]) > 0
    assert len(data["hourly_forecast"]) > 0
    assert len(data["attributions"]) >= 3

    # Ensure 1-hour spot forecast points are NEVER assigned synthetic CPCB sub-indices
    for p in data["pollutants"]:
        assert p["sub_index"] is None
        assert p["category"] is None
        assert p["data_kind"] == "forecast"
    assert data["aqi"]["aqi"] is None
    assert data["aqi"]["is_insufficient_data"] is True


async def test_summary_invalid_token_fails_closed(client: httpx.AsyncClient) -> None:
    headers = {"Authorization": "Bearer bad.token.signature"}
    resp = await client.get(
        "/api/v1/environment/summary",
        params={"latitude": 28.6139, "longitude": 77.2090},
        headers=headers,
    )
    assert resp.status_code == 401
    assert "Invalid or expired authentication credentials" in resp.json()["error"]["message"]
