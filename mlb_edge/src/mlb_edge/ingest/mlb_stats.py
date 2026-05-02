"""MLB Stats API client. Free, no key required.

Docs: https://statsapi.mlb.com/docs/  (also see the unofficial wiki at
https://github.com/toddrob99/MLB-StatsAPI/wiki)
"""
from __future__ import annotations

import datetime as dt
from typing import Any, Iterable

import requests

BASE = "https://statsapi.mlb.com/api/v1"
SPORT_ID_MLB = 1
SESSION = requests.Session()
SESSION.headers["User-Agent"] = "mlb-edge/0.1 (research)"


def _get(path: str, **params: Any) -> dict:
    r = SESSION.get(f"{BASE}{path}", params=params, timeout=30)
    r.raise_for_status()
    return r.json()


def schedule(date: dt.date | str, hydrate: str = "probablePitcher,linescore,weather,officials,venue") -> list[dict]:
    """Return all games scheduled for a given date with rich hydration."""
    if isinstance(date, dt.date):
        date = date.isoformat()
    data = _get("/schedule", sportId=SPORT_ID_MLB, date=date, hydrate=hydrate)
    games: list[dict] = []
    for day in data.get("dates", []):
        games.extend(day.get("games", []))
    return games


def schedule_range(start: dt.date, end: dt.date, hydrate: str = "probablePitcher,linescore,weather,officials,venue") -> list[dict]:
    data = _get(
        "/schedule",
        sportId=SPORT_ID_MLB,
        startDate=start.isoformat(),
        endDate=end.isoformat(),
        hydrate=hydrate,
    )
    games: list[dict] = []
    for day in data.get("dates", []):
        games.extend(day.get("games", []))
    return games


def boxscore(game_pk: int) -> dict:
    return _get(f"/game/{game_pk}/boxscore")


def linescore(game_pk: int) -> dict:
    return _get(f"/game/{game_pk}/linescore")


def live_feed(game_pk: int) -> dict:
    """Full live feed (heavy). Includes plays, pitches, lineups, officials.

    Note: live feed lives on the v1.1 endpoint, not v1.
    """
    r = SESSION.get(f"https://statsapi.mlb.com/api/v1.1/game/{game_pk}/feed/live", timeout=60)
    r.raise_for_status()
    return r.json()


def teams() -> list[dict]:
    return _get("/teams", sportId=SPORT_ID_MLB).get("teams", [])


# ---------- normalization helpers ----------

def normalize_schedule_row(g: dict) -> dict:
    """Flatten a schedule game into a row matching the `games` table schema.

    Scores and umpires are only present for completed games — we leave them None
    otherwise. Weather is sometimes an empty dict for future games.
    """
    teams_ = g.get("teams", {})
    home = teams_.get("home", {})
    away = teams_.get("away", {})
    venue = g.get("venue", {})
    weather = g.get("weather", {}) or {}
    wind = (weather.get("wind") or "").split(",") if weather else []
    wind_mph = None
    wind_dir = None
    if wind and wind[0].strip().split(" ")[0].isdigit():
        wind_mph = int(wind[0].strip().split(" ")[0])
        if len(wind) > 1:
            wind_dir = wind[1].strip()

    officials = g.get("officials") or []
    hp_ump = next(
        (o.get("official", {}).get("fullName") for o in officials if o.get("officialType") == "Home Plate"),
        None,
    )

    linescore = g.get("linescore") or {}
    innings = linescore.get("innings") or []
    home_f5 = sum((i.get("home", {}).get("runs") or 0) for i in innings[:5]) if innings else None
    away_f5 = sum((i.get("away", {}).get("runs") or 0) for i in innings[:5]) if innings else None

    return {
        "game_pk": g["gamePk"],
        "game_date": g.get("officialDate") or g.get("gameDate", "")[:10],
        "season": int(g.get("season")) if g.get("season") else None,
        "game_type": g.get("gameType"),
        "status": (g.get("status") or {}).get("detailedState"),
        "venue_id": venue.get("id"),
        "venue_name": venue.get("name"),
        "home_team_id": (home.get("team") or {}).get("id"),
        "home_team_abbr": (home.get("team") or {}).get("abbreviation") or (home.get("team") or {}).get("teamCode"),
        "away_team_id": (away.get("team") or {}).get("id"),
        "away_team_abbr": (away.get("team") or {}).get("abbreviation") or (away.get("team") or {}).get("teamCode"),
        "home_score": home.get("score"),
        "away_score": away.get("score"),
        "home_score_f5": home_f5,
        "away_score_f5": away_f5,
        "first_pitch_utc": g.get("gameDate"),
        "weather_temp_f": int(weather["temp"]) if weather.get("temp", "").isdigit() else None,
        "weather_wind_mph": wind_mph,
        "weather_wind_dir": wind_dir,
        "weather_condition": weather.get("condition"),
        "home_plate_umpire": hp_ump,
    }


def extract_probable_pitchers(g: dict, as_of_iso: str) -> list[dict]:
    out = []
    for side in ("home", "away"):
        t = (g.get("teams") or {}).get(side, {})
        pp = t.get("probablePitcher")
        if not pp:
            continue
        out.append({
            "game_pk": g["gamePk"],
            "team_side": side,
            "pitcher_id": pp.get("id"),
            "pitcher_name": pp.get("fullName"),
            "pitcher_throws": (pp.get("pitchHand") or {}).get("code"),
            "as_of": as_of_iso,
        })
    return out


GAMES_COLS = (
    "game_pk", "game_date", "season", "game_type", "status",
    "venue_id", "venue_name", "home_team_id", "home_team_abbr",
    "away_team_id", "away_team_abbr", "home_score", "away_score",
    "home_score_f5", "away_score_f5", "first_pitch_utc",
    "weather_temp_f", "weather_wind_mph", "weather_wind_dir",
    "weather_condition", "home_plate_umpire",
)


def upsert_games(conn, rows: Iterable[dict]) -> int:
    placeholders = ",".join(["?"] * len(GAMES_COLS))
    cols = ",".join(GAMES_COLS)
    updates = ",".join(f"{c}=excluded.{c}" for c in GAMES_COLS if c != "game_pk")
    sql = (
        f"INSERT INTO games ({cols}) VALUES ({placeholders}) "
        f"ON CONFLICT(game_pk) DO UPDATE SET {updates}, updated_at=CURRENT_TIMESTAMP"
    )
    rows = list(rows)
    conn.executemany(sql, [tuple(r.get(c) for c in GAMES_COLS) for r in rows])
    return len(rows)


def upsert_probable_pitchers(conn, rows: Iterable[dict]) -> int:
    sql = (
        "INSERT OR REPLACE INTO probable_pitchers "
        "(game_pk, team_side, pitcher_id, pitcher_name, pitcher_throws, as_of) "
        "VALUES (?, ?, ?, ?, ?, ?)"
    )
    rows = list(rows)
    conn.executemany(sql, [
        (r["game_pk"], r["team_side"], r["pitcher_id"], r["pitcher_name"], r["pitcher_throws"], r["as_of"])
        for r in rows
    ])
    return len(rows)
