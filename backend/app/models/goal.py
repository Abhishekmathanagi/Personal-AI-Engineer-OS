from datetime import date, datetime
from uuid import UUID

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class Goal(TimestampMixin, Base):
    """Something to finish by a date. It is done once completed_at is set."""

    __tablename__ = "goals"
    __table_args__ = (
        CheckConstraint("priority BETWEEN 1 AND 3", name="priority_range"),
        CheckConstraint("estimated_minutes BETWEEN 1 AND 1440", name="estimate_range"),
        Index("ix_goals_user_id_due_date", "user_id", "due_date"),
        Index("ix_goals_user_id_completed_at", "user_id", "completed_at"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, server_default="")
    category: Mapped[str] = mapped_column(String(20))
    priority: Mapped[int]  # 1 low, 2 medium, 3 high, so the database can sort by it
    estimated_minutes: Mapped[int | None]
    due_date: Mapped[date] = mapped_column(Date)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
