"""Authoritative CPCB Monitoring Station Directory for Delhi NCR.

Provenance & Methodology:
- Stations are official Continuous Ambient Air Quality Monitoring Stations (CAAQMS)
  operating across Delhi NCT, Noida, Greater Noida, Ghaziabad, Gurugram, and Faridabad.
- Operating environmental agencies: Delhi Pollution Control Committee (DPCC),
  Uttar Pradesh Pollution Control Board (UPPCB), Haryana State Pollution Control
  Board (HSPCB), Central Pollution Control Board (CPCB), and India Meteorological
  Department (IMD).
- Station Identifiers:
  Codes such as 'DL001', 'UP001', 'HR001' are SaansSaathi internal deterministic registry
  keys mapped to official CAAQMS station names and published geo-coordinates.
  They are not official CPCB registration serials, which vary across portal versions.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class CPCBStation:
    internal_id: str
    station_name: str
    city: str
    state: str
    latitude: float
    longitude: float
    operator_agency: str = "CAAQMS"

    @property
    def station_id(self) -> str:
        """Alias for internal_id for backward compatibility."""
        return self.internal_id


# Official CAAQMS Stations across Delhi NCR
NCR_STATIONS: list[CPCBStation] = [
    # Delhi NCT (DPCC / CPCB / IMD)
    CPCBStation("DL001", "Anand Vihar, Delhi", "Delhi", "Delhi", 28.647, 77.315, "DPCC"),
    CPCBStation("DL002", "R K Puram, Delhi", "Delhi", "Delhi", 28.563, 77.186, "DPCC"),
    CPCBStation("DL003", "Punjabi Bagh, Delhi", "Delhi", "Delhi", 28.674, 77.131, "DPCC"),
    CPCBStation("DL004", "Mandir Marg, Delhi", "Delhi", "Delhi", 28.636, 77.201, "DPCC"),
    CPCBStation("DL005", "Bawana, Delhi", "Delhi", "Delhi", 28.776, 77.051, "DPCC"),
    CPCBStation("DL006", "Jahangirpuri, Delhi", "Delhi", "Delhi", 28.733, 77.170, "DPCC"),
    CPCBStation("DL007", "Okhla Phase-2, Delhi", "Delhi", "Delhi", 28.531, 77.271, "DPCC"),
    CPCBStation("DL008", "IGI Airport (T3), Delhi", "Delhi", "Delhi", 28.562, 77.118, "IMD"),
    CPCBStation("DL009", "Lodhi Road, Delhi", "Delhi", "Delhi", 28.588, 77.221, "IMD"),
    CPCBStation("DL010", "NSIT Dwarka, Delhi", "Delhi", "Delhi", 28.609, 77.032, "CPCB"),
    # Noida & Greater Noida (UPPCB)
    CPCBStation("UP001", "Sector-62, Noida", "Noida", "Uttar Pradesh", 28.625, 77.365, "UPPCB"),
    CPCBStation("UP002", "Sector-125, Noida", "Noida", "Uttar Pradesh", 28.545, 77.326, "UPPCB"),
    CPCBStation("UP003", "Sector-1, Noida", "Noida", "Uttar Pradesh", 28.589, 77.311, "UPPCB"),
    CPCBStation(
        "UP004",
        "Knowledge Park III, Greater Noida",
        "Greater Noida",
        "Uttar Pradesh",
        28.490,
        77.508,
        "UPPCB",
    ),
    CPCBStation(
        "UP005",
        "Knowledge Park V, Greater Noida",
        "Greater Noida",
        "Uttar Pradesh",
        28.572,
        77.472,
        "UPPCB",
    ),
    # Ghaziabad (UPPCB)
    CPCBStation(
        "UP006", "Indirapuram, Ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.646, 77.370, "UPPCB"
    ),
    CPCBStation(
        "UP007", "Vasundhara, Ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.660, 77.357, "UPPCB"
    ),
    CPCBStation(
        "UP008", "Sanjay Nagar, Ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.685, 77.454, "UPPCB"
    ),
    CPCBStation("UP009", "Loni, Ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.752, 77.288, "UPPCB"),
    # Gurugram (HSPCB)
    CPCBStation("HR001", "Vikas Sadan, Gurugram", "Gurugram", "Haryana", 28.450, 77.032, "HSPCB"),
    CPCBStation("HR002", "Sector-51, Gurugram", "Gurugram", "Haryana", 28.423, 77.070, "HSPCB"),
    CPCBStation("HR003", "Teri Gram, Gurugram", "Gurugram", "Haryana", 28.428, 77.151, "HSPCB"),
    # Faridabad (HSPCB)
    CPCBStation("HR004", "Sector-11, Faridabad", "Faridabad", "Haryana", 28.377, 77.327, "HSPCB"),
    CPCBStation("HR005", "Sector-16A, Faridabad", "Faridabad", "Haryana", 28.411, 77.315, "HSPCB"),
    CPCBStation(
        "HR006", "New Industrial Town, Faridabad", "Faridabad", "Haryana", 28.396, 77.300, "HSPCB"
    ),
]


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates approximate distance between two points in km."""
    r = 6371.0  # Earth radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return r * c


def find_nearest_station(
    latitude: float, longitude: float, city_filter: str | None = None
) -> tuple[CPCBStation, float]:
    """Finds the geographically closest CPCB station to the given coordinates."""
    candidates = NCR_STATIONS
    if city_filter:
        city_lower = city_filter.strip().lower()
        filtered = [
            s
            for s in candidates
            if city_lower in s.city.lower() or city_lower in s.station_name.lower()
        ]
        if filtered:
            candidates = filtered

    best_station = candidates[0]
    best_distance = float("inf")

    for s in candidates:
        dist = haversine_distance_km(latitude, longitude, s.latitude, s.longitude)
        if dist < best_distance:
            best_distance = dist
            best_station = s

    return best_station, round(best_distance, 1)
