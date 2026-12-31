"""Rules every table must follow, including tables added later."""

from fastapi.testclient import TestClient
from sqlalchemy import Connection, func, select, text

from app.models import Base
from tests.conftest import Headers
from tests.test_goals import add_goal


def test_only_the_owner_can_read_the_tables(
    client: TestClient, me: Headers, connection: Connection
) -> None:
    """A new table without this lock would be public on a host like Supabase."""
    add_goal(client, me, "Private", "2026-03-11")
    connection.execute(text("CREATE ROLE stranger"))
    connection.execute(text("GRANT SELECT ON ALL TABLES IN SCHEMA public TO stranger"))
    assert connection.scalar(text("SELECT count(*) FROM goals")) == 1
    connection.execute(text("SET LOCAL ROLE stranger"))
    for table in Base.metadata.tables.values():
        assert connection.scalar(select(func.count()).select_from(table)) == 0, table.name
    unlocked = text(
        "SELECT relname FROM pg_class WHERE relkind = 'r' AND NOT relrowsecurity"
        " AND relnamespace = 'public'::regnamespace"
    )
    assert connection.scalars(unlocked).all() == []


def test_the_database_works_in_utc(connection: Connection) -> None:
    assert connection.scalar(text("SHOW timezone")) == "UTC"
