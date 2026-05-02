# mlb_edge

Phase 1 scaffold for an MLB betting research platform. Goal: build a data
pipeline + backtest harness honest enough to tell us whether a model has a
real edge before any pick is posted publicly.

## Status

Phase 1 of the plan from the conversation:
- [x] Project structure
- [x] SQLite schema (games, pitchers, lineups, statcast pitches, odds snapshots, predictions, bets)
- [x] MLB Stats API client (free, no key)
- [x] Statcast ingestion via pybaseball
- [x] The Odds API client (requires key)
- [x] Backtest harness scaffold (Kelly sizing, no-vig conversion, CLV)
- [ ] Baseline F5 totals model
- [ ] Walk-forward backtest on 2023–2025
- [ ] Live paper-trade loop
- [ ] Twitter posting layer

## Setup

```bash
pip install -r requirements.txt
cp .env.example .env
# edit .env and add ODDS_API_KEY when you have one (https://the-odds-api.com)

python scripts/init_db.py
PYTHONPATH=src python scripts/smoke_test.py
```

The smoke test pulls today's MLB schedule and persists it. Add an
`ODDS_API_KEY` to also pull current odds.

## Layout

```
mlb_edge/
├── src/mlb_edge/
│   ├── config.py              # env + paths
│   ├── db/
│   │   ├── schema.sql         # SQLite schema
│   │   └── connection.py      # connect / transaction / init_db
│   ├── ingest/
│   │   ├── mlb_stats.py       # MLB Stats API (schedule, boxscore, lineups)
│   │   ├── statcast.py        # pybaseball pitch-by-pitch
│   │   ├── odds.py            # The Odds API
│   │   ├── weather.py         # NWS forecasts (live picks)
│   │   └── umpires.py         # ump strike-zone signals (TODO)
│   ├── models/                # prediction models go here
│   └── backtest/
│       └── harness.py         # walk-forward backtest, Kelly, CLV
├── scripts/
│   ├── init_db.py
│   └── smoke_test.py
└── data/                      # SQLite db, gitignored
```

## Data sources

| Source | Cost | Auth | Coverage |
|---|---|---|---|
| MLB Stats API | free | none | schedule, boxscores, lineups, umpires, weather (post-game), play-by-play |
| pybaseball / Statcast | free | none | pitch-by-pitch back to 2008 |
| The Odds API | $0–500/mo | key | live odds across US books; historical on paid tier |
| NWS api.weather.gov | free | none | pre-game weather forecasts at venue lat/lng |
| UmpScorecards | scrape | none | umpire strike-zone tendencies (TODO) |

### Historical odds — the gating constraint

Backtests are only as honest as the odds we used to score them.

- The Odds API historical endpoint requires a paid plan (~$30+/mo). It's
  the cleanest source. Lookback depends on tier.
- Free alternative: community-uploaded MLB historical odds datasets on
  Kaggle (varying quality, gaps).
- For F5 markets specifically, historical data is harder to find — F5 lines
  weren't widely tracked until ~2020.

## Backtest rules (non-negotiable)

These are baked into the harness because skipping any of them produces
fictional results:

1. **Walk-forward only.** Train on data through day T, predict T+1. No global
   train/test splits.
2. **No look-ahead.** Every row in the schema has timestamps. Predictions at
   time T may only use rows with `inserted_at <= T`.
3. **Price at bet time, not closing.** Use the `odds_snapshots` row whose
   `captured_at` most-recently-precedes the simulated decision. Closing line
   is captured separately for CLV.
4. **CLV is the primary metric.** ROI is too noisy under ~1000 bets. Average
   CLV stabilizes faster and predicts long-run profitability.
5. **Account for vig.** Convert market odds to no-vig fair before measuring
   model edge. `backtest.harness.no_vig_two_way()` is the helper.

## Next steps

In rough order:

1. **Backfill schedule + statcast** for 2023–2025 seasons. `mlb_stats.schedule_range`
   + `statcast.fetch_range` (week-sized chunks to stay polite).
2. **Get an Odds API key** (or alternative historical source) and start
   capturing snapshots every 10–15 minutes for in-season games. Build up live
   history.
3. **Baseline F5 totals model.** Features: starter Stuff+/SIERA, opposing
   team wOBA vs handedness, park run factor, weather (wind to/from CF, temp),
   ump CSAA. GBM (LightGBM) on totals_1st_5_innings.
4. **Walk-forward backtest** on whatever historical odds we can assemble.
   Score on CLV, not ROI. Calibration plots for predicted vs actual probabilities.
5. **Paper trade live** for 4–6 weeks before posting anything publicly. Need
   ~50+ tracked picks of positive-CLV evidence to feel confident.
6. Posting layer (Twitter) and platform UI come AFTER the model has
   demonstrated edge. Not before.

## Sandbox note

The development sandbox blocks outbound HTTP, so `smoke_test.py` and any
ingestion calls must be run from a machine with internet access to actually
fetch data. The DB init and code structure all work offline.
