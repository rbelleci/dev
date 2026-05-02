"""Weather ingestion.

For completed games we already get observed weather from the MLB Stats API
schedule hydrate (`weather` field). That's enough for backtests.

For LIVE picks (predicting before first pitch), we need a forecast at the
ballpark. NWS (api.weather.gov) is free, no key, US-only. We need lat/lng for
each MLB venue — the MLB Stats API venue endpoint provides those.

Wind direction relative to home plate is the actually useful feature for
totals modeling. NWS gives compass direction; we'll need a per-stadium
mapping of plate-to-CF azimuth to convert to "out to CF" / "in from CF".
That mapping is a TODO — sourced from sites like swishanalytics or hand-built.
"""
from __future__ import annotations

import requests

NWS_BASE = "https://api.weather.gov"
SESSION = requests.Session()
SESSION.headers["User-Agent"] = "mlb-edge/0.1 (research; contact@example.com)"


def points(lat: float, lng: float) -> dict:
    r = SESSION.get(f"{NWS_BASE}/points/{lat},{lng}", timeout=30)
    r.raise_for_status()
    return r.json()


def forecast_hourly(lat: float, lng: float) -> dict:
    p = points(lat, lng)
    url = p["properties"]["forecastHourly"]
    r = SESSION.get(url, timeout=30)
    r.raise_for_status()
    return r.json()


# TODO: stadium coordinates + plate azimuth table.
# Plan: pull venue coords once via MLB Stats API /venues/{id}?hydrate=location,
# hand-fill plate->CF azimuth from stadium diagrams.
STADIUM_COORDS: dict[int, tuple[float, float, float]] = {
    # venue_id: (lat, lng, plate_to_cf_azimuth_degrees)
    # populate as needed
}
