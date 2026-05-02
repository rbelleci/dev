"""Umpire data.

Home plate umpire NAME comes from MLB Stats API (already in schedule hydrate).
The useful signal — strike zone tendencies, called-strikes-above-expectation,
runs-impact — comes from UmpScorecards (umpscorecards.com). They publish via
Twitter/web but no public API.

Options to integrate later:
  1. Scrape umpscorecards.com summary tables (per-umpire season aggregates)
  2. Build our own zone analysis from Statcast called pitches
     (we have plate_x/plate_z + description='called_strike' / 'ball')

Option 2 is more work but doesn't depend on a fragile scraper, and the data
is already in our statcast_pitches table. That's the path forward.
"""
from __future__ import annotations

# Placeholder. Real implementation will be a SQL/pandas job over statcast_pitches:
#   - filter to called pitches (description in {'called_strike','ball'})
#   - join with games on game_pk to attach home_plate_umpire
#   - compute called-strike rate inside vs outside the rulebook zone
#   - aggregate by umpire over a rolling window (last N games)
