import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

ODDS_API_KEY = os.getenv("ODDS_API_KEY")
DB_PATH = ROOT / os.getenv("DB_PATH", "data/mlb.db")

DB_PATH.parent.mkdir(parents=True, exist_ok=True)
