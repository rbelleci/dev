import sqlite3
from contextlib import contextmanager
from pathlib import Path

from mlb_edge.config import DB_PATH


def connect(path: Path | str = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


@contextmanager
def transaction(path: Path | str = DB_PATH):
    conn = connect(path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(path: Path | str = DB_PATH) -> None:
    schema = (Path(__file__).parent / "schema.sql").read_text()
    with transaction(path) as conn:
        conn.executescript(schema)
