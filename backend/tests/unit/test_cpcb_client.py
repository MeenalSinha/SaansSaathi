from __future__ import annotations

from datetime import UTC, datetime
from unittest.mock import AsyncMock

import httpx
import pytest
from app.core.config import Settings
from app.domain.environmental.enums import Pollutant, QualityStatus
from app.integrations.cpcb.client import CPCBClient
from app.integrations.cpcb.stations import CPCBStation


@pytest.fixture
def test_settings() -> Settings:
    return Settings(
        app_env="test",
        cors_allowed_origins=["https://frontend.invalid"],
        data_gov_in_api_key="test_api_key",
    )


def test_zero_value_preservation(test_settings: Settings) -> None:
    client = CPCBClient(test_settings, AsyncMock(spec=httpx.AsyncClient))
    record_zero = {"pollutant_id": "PM2.5", "pollutant_avg": 0.0}
    val = client._extract_pollutant_val(record_zero)
    assert val == 0.0

    record_nonzero = {"pollutant_id": "PM10", "pollutant_avg": 55.4}
    assert client._extract_pollutant_val(record_nonzero) == 55.4

    record_na = {"pollutant_id": "NO2", "pollutant_avg": "NA"}
    assert client._extract_pollutant_val(record_na) is None


def test_station_matching_never_aggregates_multiple_stations(test_settings: Settings) -> None:
    client = CPCBClient(test_settings, AsyncMock(spec=httpx.AsyncClient))
    station = CPCBStation("DL001", "Anand Vihar, Delhi", "Delhi", "Delhi", 28.647, 77.315)
    fetched_at = datetime.now(UTC)

    # Simulated response with records from TWO different stations in Delhi
    payload = {
        "records": [
            {
                "station": "R K Puram, Delhi - DPCC",
                "pollutant_id": "PM2.5",
                "pollutant_avg": "120.5",
                "last_update": "2026-11-27T10:00:00Z",
            },
            {
                "station": "R K Puram, Delhi - DPCC",
                "pollutant_id": "PM10",
                "pollutant_avg": "210.0",
                "last_update": "2026-11-27T10:00:00Z",
            },
            {
                "station": "Punjabi Bagh, Delhi - DPCC",
                "pollutant_id": "NO2",
                "pollutant_avg": "85.0",
                "last_update": "2026-11-27T10:00:00Z",
            },
        ]
    }
    mock_resp = httpx.Response(200, json=payload, request=httpx.Request("GET", "https://api.test"))

    # When fallback occurs, it should lock onto ONE station (R K Puram) and NOT mix Punjabi Bagh NO2
    obs = client._parse_ogd_response(mock_resp, station, fetched_at)
    assert obs.quality_status == QualityStatus.VALID
    assert (
        len(obs.measurements) == 2
    )  # Only PM2.5 and PM10 from R K Puram, NOT NO2 from Punjabi Bagh
    pollutants = {m.pollutant for m in obs.measurements}
    assert Pollutant.PM2_5 in pollutants
    assert Pollutant.PM10 in pollutants
    assert Pollutant.NO2 not in pollutants


def test_observation_timestamp_never_replaces_with_fetched_at(test_settings: Settings) -> None:
    client = CPCBClient(test_settings, AsyncMock(spec=httpx.AsyncClient))
    station = CPCBStation("DL001", "Anand Vihar, Delhi", "Delhi", "Delhi", 28.647, 77.315)
    fetched_at = datetime(2026, 11, 27, 15, 30, tzinfo=UTC)

    # Record has NO last_update timestamp
    payload = {
        "records": [
            {
                "station": "Anand Vihar, Delhi",
                "pollutant_id": "PM2.5",
                "pollutant_avg": "95.0",
            }
        ]
    }
    mock_resp = httpx.Response(200, json=payload, request=httpx.Request("GET", "https://api.test"))
    obs = client._parse_ogd_response(mock_resp, station, fetched_at)
    # observed_at must remain None, NEVER replaced by fetched_at
    assert obs.observed_at is None
    assert obs.fetched_at == fetched_at
