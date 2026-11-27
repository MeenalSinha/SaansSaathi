# Station Directory Validation & Methodology

## Station Directory Provenance
The station registry in `backend/app/integrations/cpcb/stations.py` contains 24 official Continuous Ambient Air Quality Monitoring Stations (CAAQMS) deployed across Delhi NCT and the National Capital Region (NCR).

### Managing Environmental Agencies
- **Delhi NCT (10 Stations):** Delhi Pollution Control Committee (DPCC), India Meteorological Department (IMD), and Central Pollution Control Board (CPCB).
- **Noida & Greater Noida (5 Stations):** Uttar Pradesh Pollution Control Board (UPPCB).
- **Ghaziabad (4 Stations):** Uttar Pradesh Pollution Control Board (UPPCB).
- **Gurugram (3 Stations):** Haryana State Pollution Control Board (HSPCB).
- **Faridabad (3 Stations):** Haryana State Pollution Control Board (HSPCB).

### Station Identifiers vs Official Serials
The station codes (`DL001`–`DL010`, `UP001`–`UP009`, `HR001`–`HR006`) are **internal deterministic registry keys** maintained by SaansSaathi to provide immutable references across API versions. Official portal registration serials frequently change across data.gov.in releases; therefore, station lookup uses published station names (e.g. "Anand Vihar, Delhi - DPCC") and published geographical coordinates.

### Haversine Proximity Matching
When a household provides rounded coordinates, `find_nearest_station` calculates the great-circle distance using the haversine formula ($R = 6371.0 \text{ km}$). The nearest station name and approximate distance are surfaced with an explicit caveat:
> *"A monitoring station's reading is not necessarily the air quality inside your home or on your exact street."*
