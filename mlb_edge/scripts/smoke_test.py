"""End-to-end smoke test: pull one day of MLB schedule + odds (if key set)
and persist to SQLite. Run after `python scripts/init_db.py`.

Usage:
    python scripts/smoke_test.py              # today
    python scripts/smoke_test.py 2025-07-15   # specific date
"""
import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from mlb_edge.db.connection import transaction
from mlb_edge.ingest import mlb_stats
from mlb_edge.ingest import odds as odds_mod
from mlb_edge.config import ODDS_API_KEY


def main(date_str: str | None = None) -> None:
    date = dt.date.fromisoformat(date_str) if date_str else dt.date.today()
    now_iso = dt.datetime.utcnow().isoformat() + "Z"
    print(f"=== Smoke test for {date} ===")

    print("[1/3] Pulling schedule from MLB Stats API...")
    games = mlb_stats.schedule(date)
    print(f"  {len(games)} games")

    if not games:
        print("  No games on this date. Try another.")
        return

    norm_games = [mlb_stats.normalize_schedule_row(g) for g in games]
    probables = []
    for g in games:
        probables.extend(mlb_stats.extract_probable_pitchers(g, now_iso))

    with transaction() as conn:
        n = mlb_stats.upsert_games(conn, norm_games)
        np_ = mlb_stats.upsert_probable_pitchers(conn, probables)
    print(f"  upserted {n} games, {np_} probable pitcher rows")

    sample = norm_games[0]
    print(f"  sample game: {sample['away_team_abbr']} @ {sample['home_team_abbr']} "
          f"({sample['venue_name']}) status={sample['status']} "
          f"score={sample['away_score']}-{sample['home_score']} f5={sample['away_score_f5']}-{sample['home_score_f5']}")

    print("[2/3] Pulling current odds from The Odds API...")
    if not ODDS_API_KEY:
        print("  SKIPPED — set ODDS_API_KEY in .env to enable")
    else:
        try:
            events = odds_mod.odds(markets=("h2h", "spreads", "totals"))
            print(f"  {len(events)} events with odds")
            if events:
                snaps = odds_mod.flatten_event_to_snapshots(events[0], now_iso)
                print(f"  first event flattened to {len(snaps)} snapshot rows")
                print(f"    sample: {snaps[0] if snaps else 'none'}")
        except odds_mod.OddsAPIError as e:
            print(f"  ERROR: {e}")

    print("[3/3] Statcast pull skipped in smoke test (heavy). Run separately.")
    print("\n=== Done ===")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
