"""Database connection."""

from collections.abc import Iterator
from functools import lru_cache

import psycopg
from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    # pool_pre_ping replaces connections that died, for example after a database restart.
    engine = create_engine(
        get_settings().database_url, pool_pre_ping=True, connect_args={"connect_timeout": 5}
    )
    event.listen(engine, "connect", _use_utc)
    return engine


def _use_utc(connection: psycopg.Connection, _: object) -> None:
    """Times don't depend on the computer the database runs on. A command is used for this because
    a connection pooler, such as the one from Supabase, can ignore start options."""
    connection.execute("SET TIME ZONE 'UTC'")
    connection.commit()


def get_db() -> Iterator[Session]:
    """One session per request. Services commit; anything uncommitted is rolled back."""
    with Session(get_engine(), expire_on_commit=False) as session:
        yield session
