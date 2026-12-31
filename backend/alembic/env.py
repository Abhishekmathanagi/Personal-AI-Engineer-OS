"""Runs database migrations. The address comes from the app's settings."""

from alembic import context
from app.database.session import get_engine
from app.models import Base


def run_migrations() -> None:
    with get_engine().connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    raise SystemExit("Offline mode is not supported. Start the database first.")
run_migrations()
