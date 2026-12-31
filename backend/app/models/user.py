from uuid import UUID

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class User(TimestampMixin, Base):
    """Profile data. Passwords stay in Supabase and never reach this database."""

    __tablename__ = "users"

    # The same ID Supabase puts in the login token.
    id: Mapped[UUID] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320))
    display_name: Mapped[str] = mapped_column(String(80), server_default="")
    # Empty until the browser reports it. Streaks and "today" depend on it.
    timezone: Mapped[str | None] = mapped_column(String(64))
