-- MLB edge platform schema. SQLite.
-- Designed for backtest correctness: every row is keyed to game_pk + as_of timestamps
-- so we can reconstruct what was knowable at the moment a bet would have been placed.

CREATE TABLE IF NOT EXISTS games (
    game_pk INTEGER PRIMARY KEY,
    game_date TEXT NOT NULL,
    season INTEGER NOT NULL,
    game_type TEXT,                 -- R, F, D, L, W, S, E, A, P
    status TEXT,
    venue_id INTEGER,
    venue_name TEXT,
    home_team_id INTEGER,
    home_team_abbr TEXT,
    away_team_id INTEGER,
    away_team_abbr TEXT,
    home_score INTEGER,
    away_score INTEGER,
    home_score_f5 INTEGER,          -- through 5 innings
    away_score_f5 INTEGER,
    first_pitch_utc TEXT,
    weather_temp_f INTEGER,
    weather_wind_mph INTEGER,
    weather_wind_dir TEXT,
    weather_condition TEXT,
    home_plate_umpire TEXT,
    inserted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_games_date ON games(game_date);
CREATE INDEX IF NOT EXISTS idx_games_season ON games(season);

CREATE TABLE IF NOT EXISTS probable_pitchers (
    game_pk INTEGER NOT NULL,
    team_side TEXT NOT NULL,        -- 'home' | 'away'
    pitcher_id INTEGER,
    pitcher_name TEXT,
    pitcher_throws TEXT,            -- 'L' | 'R'
    as_of TEXT NOT NULL,            -- when this was recorded; lineups can change
    PRIMARY KEY (game_pk, team_side, as_of)
);

CREATE TABLE IF NOT EXISTS lineups (
    game_pk INTEGER NOT NULL,
    team_side TEXT NOT NULL,
    batting_order INTEGER NOT NULL, -- 1-9
    player_id INTEGER,
    player_name TEXT,
    bats TEXT,
    position TEXT,
    as_of TEXT NOT NULL,
    PRIMARY KEY (game_pk, team_side, batting_order, as_of)
);

-- Raw Statcast pitch-by-pitch (pulled via pybaseball). Heavy table.
-- Keep wide; we'll normalize derivatives downstream.
CREATE TABLE IF NOT EXISTS statcast_pitches (
    game_pk INTEGER NOT NULL,
    game_date TEXT NOT NULL,
    pitcher INTEGER,
    batter INTEGER,
    inning INTEGER,
    pitch_type TEXT,
    release_speed REAL,
    release_spin_rate REAL,
    pfx_x REAL,
    pfx_z REAL,
    plate_x REAL,
    plate_z REAL,
    description TEXT,
    events TEXT,
    estimated_woba_using_speedangle REAL,
    woba_value REAL,
    launch_speed REAL,
    launch_angle REAL,
    pitch_number INTEGER,
    at_bat_number INTEGER,
    PRIMARY KEY (game_pk, at_bat_number, pitch_number)
);
CREATE INDEX IF NOT EXISTS idx_statcast_date ON statcast_pitches(game_date);
CREATE INDEX IF NOT EXISTS idx_statcast_pitcher ON statcast_pitches(pitcher);

-- Snapshots of betting markets. Multiple rows per game/market over time so we
-- can pick the price as_of a backtest decision point and compute CLV vs close.
CREATE TABLE IF NOT EXISTS odds_snapshots (
    game_pk INTEGER NOT NULL,
    book TEXT NOT NULL,
    market TEXT NOT NULL,           -- 'h2h', 'spreads', 'totals', 'totals_f5', etc.
    side TEXT NOT NULL,             -- 'home', 'away', 'over', 'under'
    line REAL,                      -- spread/total number; null for h2h
    price_american INTEGER NOT NULL,
    price_decimal REAL NOT NULL,
    captured_at TEXT NOT NULL,      -- ISO8601 UTC
    is_closing INTEGER DEFAULT 0,
    PRIMARY KEY (game_pk, book, market, side, line, captured_at)
);
CREATE INDEX IF NOT EXISTS idx_odds_game ON odds_snapshots(game_pk);
CREATE INDEX IF NOT EXISTS idx_odds_market ON odds_snapshots(market);

-- Model predictions. Every prediction is dated; we never overwrite history.
CREATE TABLE IF NOT EXISTS predictions (
    prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_name TEXT NOT NULL,
    model_version TEXT NOT NULL,
    game_pk INTEGER NOT NULL,
    market TEXT NOT NULL,
    side TEXT NOT NULL,
    line REAL,
    predicted_prob REAL NOT NULL,   -- model probability that this side wins
    fair_price_decimal REAL,        -- 1 / predicted_prob
    edge REAL,                      -- (predicted_prob - implied_prob_at_market)
    market_price_decimal REAL,
    market_book TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_predictions_game ON predictions(game_pk);
CREATE INDEX IF NOT EXISTS idx_predictions_model ON predictions(model_name, model_version);

-- Recorded bets (real or paper). Closing line captured later for CLV.
CREATE TABLE IF NOT EXISTS bets (
    bet_id INTEGER PRIMARY KEY AUTOINCREMENT,
    prediction_id INTEGER REFERENCES predictions(prediction_id),
    game_pk INTEGER NOT NULL,
    market TEXT NOT NULL,
    side TEXT NOT NULL,
    line REAL,
    book TEXT NOT NULL,
    price_decimal_at_bet REAL NOT NULL,
    price_decimal_at_close REAL,    -- filled in after game starts
    stake REAL NOT NULL,
    result TEXT,                    -- 'win', 'loss', 'push', 'void', null until graded
    profit REAL,
    placed_at TEXT NOT NULL,
    is_paper INTEGER DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_bets_game ON bets(game_pk);
