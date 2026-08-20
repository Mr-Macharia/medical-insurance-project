"""Server-side session storage for the agent.

Without a `db`, an Agno Agent keeps nothing between requests: every AG-UI run
starts from whatever messages the client replayed, so "threads" existed only in
the frontend. Attaching a db lets the agent own its own history, keyed by the
AG-UI thread_id (passed through as session_id by agno's AG-UI router) and the
caller's user_id — which is what makes concurrent, per-user threads real.

Postgres in deployment (Railway supplies DATABASE_URL); SQLite locally so a
clone still runs with no services to stand up.
"""

import os
from pathlib import Path

from agno.db.base import BaseDb
from agno.utils.log import log_info


def build_session_db() -> BaseDb:
    """Postgres when DATABASE_URL is set, else a local SQLite file."""
    db_url = os.getenv("DATABASE_URL", "").strip()

    if db_url:
        from agno.db.postgres import PostgresDb

        # Railway hands out `postgresql://`; SQLAlchemy needs a driver-qualified
        # scheme to pick psycopg 3 over the (uninstalled) psycopg2 default.
        if db_url.startswith("postgres://"):
            db_url = db_url.replace("postgres://", "postgresql://", 1)
        if db_url.startswith("postgresql://"):
            db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

        log_info("Session storage: Postgres")
        return PostgresDb(db_url=db_url, session_table="agent_sessions")

    from agno.db.sqlite import SqliteDb

    db_file = Path(__file__).resolve().parent.parent / "data" / "sessions.db"
    db_file.parent.mkdir(parents=True, exist_ok=True)
    log_info(f"Session storage: SQLite ({db_file})")
    return SqliteDb(db_file=str(db_file), session_table="agent_sessions")
