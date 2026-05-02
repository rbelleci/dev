"""Statcast pitch-by-pitch ingestion via pybaseball.

pybaseball wraps Baseball Savant. Pulls are heavy and rate-limited at the source,
so we batch by day and cache locally. For backfills, prefer
`statcast(start_dt, end_dt)` in week-or-month chunks.
"""
from __future__ import annotations

import datetime as dt
from typing import Iterable

import pandas as pd
from pybaseball import statcast, statcast_pitcher, statcast_batter, cache

cache.enable()  # pybaseball's local cache; saves to ~/.pybaseball/cache

STATCAST_COLS = (
    "game_pk", "game_date", "pitcher", "batter", "inning", "pitch_type",
    "release_speed", "release_spin_rate", "pfx_x", "pfx_z", "plate_x", "plate_z",
    "description", "events", "estimated_woba_using_speedangle", "woba_value",
    "launch_speed", "launch_angle", "pitch_number", "at_bat_number",
)


def fetch_day(date: dt.date | str) -> pd.DataFrame:
    if isinstance(date, dt.date):
        date = date.isoformat()
    df = statcast(start_dt=date, end_dt=date)
    return df


def fetch_range(start: dt.date, end: dt.date) -> pd.DataFrame:
    return statcast(start_dt=start.isoformat(), end_dt=end.isoformat())


def upsert_pitches(conn, df: pd.DataFrame) -> int:
    if df is None or df.empty:
        return 0
    keep = [c for c in STATCAST_COLS if c in df.columns]
    df = df[keep].copy()
    df["game_date"] = df["game_date"].astype(str)
    rows = [tuple(r) for r in df[list(STATCAST_COLS)].itertuples(index=False, name=None)] \
        if all(c in df.columns for c in STATCAST_COLS) else \
        [tuple(r.get(c) for c in STATCAST_COLS) for r in df.to_dict("records")]
    placeholders = ",".join(["?"] * len(STATCAST_COLS))
    cols = ",".join(STATCAST_COLS)
    sql = f"INSERT OR REPLACE INTO statcast_pitches ({cols}) VALUES ({placeholders})"
    conn.executemany(sql, rows)
    return len(rows)
