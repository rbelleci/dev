"""Initialize the SQLite database from schema.sql."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from mlb_edge.config import DB_PATH
from mlb_edge.db.connection import init_db


def main() -> None:
    print(f"Initializing DB at {DB_PATH}")
    init_db()
    print("Done.")


if __name__ == "__main__":
    main()
