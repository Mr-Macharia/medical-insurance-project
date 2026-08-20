"""Shared resources for the Medical Insurance Demo agent.

Single source of truth for paths, the handoff-bundle registries, and one
DuckDB connection with a `members` view over the clean parquet. Import from
here — never re-read the JSONs or open new connections ad hoc.
"""
import json
from functools import lru_cache
from pathlib import Path

import duckdb

AGENT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = AGENT_ROOT / "data"
MODELS_DIR = AGENT_ROOT / "models"
PARQUET_PATH = DATA_DIR / "medical_insurance_clean.parquet"


@lru_cache(maxsize=1)
def schema_registry() -> dict:
    return json.loads((DATA_DIR / "meta" / "schema.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def kpis() -> dict:
    return json.loads((DATA_DIR / "meta" / "kpis.json").read_text(encoding="utf-8"))["kpis"]


@lru_cache(maxsize=1)
def models_registry() -> dict:
    return json.loads((DATA_DIR / "meta" / "models.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def get_db() -> duckdb.DuckDBPyConnection:
    """One in-memory DuckDB connection with the canonical `members` view.

    DuckDB views over parquet are lazy (no data copy), so this is cheap.
    Shared by DuckDbTools (via connection=) and the chart toolkit.
    """
    con = duckdb.connect(database=":memory:")
    con.execute(
        f"CREATE VIEW members AS SELECT * FROM '{PARQUET_PATH.as_posix()}'"
    )
    return con


def column(name: str) -> str:
    """Quote a display column name for SQL (names contain spaces)."""
    return f'"{name}"'
