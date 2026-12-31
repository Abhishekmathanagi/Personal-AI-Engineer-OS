from uuid import UUID

from sqlalchemy import CheckConstraint, String
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class User(TimestampMixin, Base):
    """Profile data. Passwords stay in Supabase and never reach this database."""

    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("daily_study_minutes BETWEEN 1 AND 1440", name="study_target_range"),
    )

    # The same ID Supabase puts in the login token.
    id: Mapped[UUID] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320))
    display_name: Mapped[str] = mapped_column(String(80), server_default="")
    # Empty until the browser reports it. Streaks and "today" depend on it.
    timezone: Mapped[str | None] = mapped_column(String(64))
    daily_study_minutes: Mapped[int | None]  # the daily study target, if there is one
    muted_notifications: Mapped[list[str]] = mapped_column(ARRAY(String(20)), server_default="{}")
