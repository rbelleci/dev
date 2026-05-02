"""Backtest harness scaffold.

Design rules — these are the non-negotiables that keep a backtest honest:

1. WALK-FORWARD ONLY. Train on data up to day T, predict day T+1, advance.
   No global train/test splits. No K-fold across time.
2. NO LOOK-AHEAD. A prediction at time T may only use data with
   inserted_at <= T. The schema timestamps every row for this reason.
3. PRICE AT BET TIME, not closing. Use the odds_snapshots row whose
   captured_at most-recently-precedes the simulated bet time. Closing line
   is captured separately for CLV measurement, never for backtest stake.
4. CLV IS THE PRIMARY METRIC. ROI is noisy over <1000 bets. Average CLV
   stabilizes much faster and predicts long-run profitability.
5. ACCOUNT FOR VIG. Implied probabilities from offered odds sum to >100%.
   Convert market odds to no-vig fair via proportional or Shin method
   before measuring model edge.

What's stubbed below: model interface, single-day evaluation loop, CLV
calculation. Concrete models go under mlb_edge.models and are registered here.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass
from typing import Protocol

from mlb_edge.ingest.odds import american_to_decimal, implied_prob


class Model(Protocol):
    name: str
    version: str

    def predict(self, game_pk: int, market: str, as_of: dt.datetime) -> dict:
        """Return {'side': 'home'|'away'|'over'|'under', 'prob': float}.

        May raise NotPredictable if the model has no view on this market.
        """
        ...


class NotPredictable(Exception):
    pass


@dataclass
class PaperBet:
    game_pk: int
    market: str
    side: str
    line: float | None
    book: str
    price_decimal_at_bet: float
    price_decimal_at_close: float | None
    stake: float
    edge: float
    placed_at: str


def no_vig_two_way(price_a_decimal: float, price_b_decimal: float) -> tuple[float, float]:
    """Proportional method. Returns (fair_prob_a, fair_prob_b)."""
    pa = 1 / price_a_decimal
    pb = 1 / price_b_decimal
    total = pa + pb
    return pa / total, pb / total


def kelly_fraction(p: float, decimal_price: float, fraction: float = 0.25) -> float:
    """Fractional Kelly stake as a share of bankroll.

    p: model probability of win
    decimal_price: offered decimal odds
    fraction: fractional-Kelly multiplier (0.25 = quarter-Kelly is the standard
              conservative choice; full Kelly is too volatile for picks volume)
    """
    b = decimal_price - 1
    edge = (p * decimal_price) - 1
    if edge <= 0 or b <= 0:
        return 0.0
    full = edge / b
    return max(0.0, full * fraction)


def clv(price_at_bet_decimal: float, price_at_close_decimal: float) -> float:
    """Closing line value as a percentage. Positive = beat the close.

    Standard convention: log of (your odds / closing odds), expressed as %.
    """
    if not price_at_close_decimal or price_at_close_decimal <= 1:
        return 0.0
    import math
    return math.log(price_at_bet_decimal / price_at_close_decimal) * 100


def grade_bet(bet: PaperBet, game_result: dict) -> tuple[str, float]:
    """Return (result, profit). Stub — implement per-market logic."""
    raise NotImplementedError("market-specific grading not yet implemented")


# TODO next:
# - run_backtest(model, start_date, end_date) → DataFrame of bets + summary stats
# - Hit rate, ROI, avg CLV, calibration buckets
# - Bootstrap CIs on ROI and CLV
