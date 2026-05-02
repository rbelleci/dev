"""The Odds API client.

Docs: https://the-odds-api.com/liveapi/guides/v4/

Free tier: 500 requests/month. Paid tiers start ~$30/mo.
We need both LIVE polling (for current prices when posting picks) and
HISTORICAL pulls (for backtests). Historical requires the paid plan.

Markets we care about for MLB:
  - h2h            (moneyline)
  - spreads        (run line)
  - totals         (full-game O/U)
  - alternate_*    (alternate lines)
  - h2h_1st_5_innings, totals_1st_5_innings, spreads_1st_5_innings   (F5 markets)
  - player_*       (player props — separate endpoint per game)
"""
from __future__ import annotations

import datetime as dt
from typing import Any, Iterable

import requests

from mlb_edge.config import ODDS_API_KEY

BASE = "https://api.the-odds-api.com/v4"
SPORT_KEY = "baseball_mlb"
SESSION = requests.Session()


class OddsAPIError(RuntimeError):
    pass


def _require_key() -> str:
    if not ODDS_API_KEY:
        raise OddsAPIError("ODDS_API_KEY not set. Copy .env.example to .env and add your key.")
    return ODDS_API_KEY


def _get(path: str, **params: Any) -> Any:
    params = {"apiKey": _require_key(), **params}
    r = SESSION.get(f"{BASE}{path}", params=params, timeout=30)
    if r.status_code == 401:
        raise OddsAPIError("Invalid API key")
    if r.status_code == 422:
        raise OddsAPIError(f"Bad request: {r.text}")
    r.raise_for_status()
    return r.json()


def list_sports() -> list[dict]:
    return _get("/sports")


def odds(
    markets: Iterable[str] = ("h2h", "spreads", "totals"),
    regions: str = "us",
    odds_format: str = "american",
    bookmakers: str | None = None,
) -> list[dict]:
    """Current odds across sportsbooks for all upcoming MLB games."""
    params: dict[str, Any] = {
        "markets": ",".join(markets),
        "regions": regions,
        "oddsFormat": odds_format,
    }
    if bookmakers:
        params["bookmakers"] = bookmakers
    return _get(f"/sports/{SPORT_KEY}/odds", **params)


def event_odds(event_id: str, markets: Iterable[str], regions: str = "us") -> dict:
    """Per-event endpoint, required for player props markets."""
    return _get(
        f"/sports/{SPORT_KEY}/events/{event_id}/odds",
        markets=",".join(markets),
        regions=regions,
        oddsFormat="american",
    )


def historical_odds(
    iso_timestamp: str,
    markets: Iterable[str] = ("h2h", "spreads", "totals"),
    regions: str = "us",
) -> dict:
    """Snapshot of odds at a past timestamp. Requires paid plan."""
    return _get(
        f"/historical/sports/{SPORT_KEY}/odds",
        date=iso_timestamp,
        markets=",".join(markets),
        regions=regions,
        oddsFormat="american",
    )


# ---------- normalization ----------

def american_to_decimal(american: int) -> float:
    if american >= 100:
        return 1 + american / 100
    return 1 + 100 / abs(american)


def implied_prob(american: int) -> float:
    """Vig-included implied probability."""
    if american >= 100:
        return 100 / (american + 100)
    return abs(american) / (abs(american) + 100)


def flatten_event_to_snapshots(event: dict, captured_at: str) -> list[dict]:
    """Turn an event payload into rows for the odds_snapshots table.

    NOTE: The Odds API returns event_id (their internal id), not MLB game_pk.
    Matching to game_pk happens downstream by (date, home_abbr, away_abbr).
    We attach the event_id and team names so the matcher can resolve later.
    """
    rows = []
    for bm in event.get("bookmakers", []):
        book = bm["key"]
        for mkt in bm.get("markets", []):
            market = mkt["key"]
            for outcome in mkt.get("outcomes", []):
                price = outcome["price"]
                line = outcome.get("point")
                if market == "h2h":
                    side = "home" if outcome["name"] == event["home_team"] else "away"
                elif market in ("spreads", "totals", "spreads_1st_5_innings", "totals_1st_5_innings"):
                    if outcome["name"] in (event["home_team"], event["away_team"]):
                        side = "home" if outcome["name"] == event["home_team"] else "away"
                    else:
                        side = outcome["name"].lower()  # over / under
                else:
                    side = outcome["name"].lower()
                rows.append({
                    "event_id": event["id"],
                    "home_team": event["home_team"],
                    "away_team": event["away_team"],
                    "commence_time": event["commence_time"],
                    "book": book,
                    "market": market,
                    "side": side,
                    "line": line,
                    "price_american": int(price),
                    "price_decimal": american_to_decimal(int(price)),
                    "captured_at": captured_at,
                })
    return rows
