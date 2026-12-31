"""Database connection."""

from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    # pool_pre_ping replaces connections that died, for example after a database restart.
    return create_engine(
        get_settings().database_url,
        pool_pre_ping=True,
        # Always UTC, so times don't depend on the computer the database runs on.
        connect_args={"connect_timeout": 5, "options": "-c timezone=UTC"},
    )


def get_db() -> Iterator[Session]:
    """One session per request. Services commit; anything uncommitted is rolled back."""
    with Session(get_engine(), expire_on_commit=False) as session:
        yield session
