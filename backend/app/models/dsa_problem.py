from datetime import date
from uuid import UUID

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class DsaProblem(TimestampMixin, Base):
    """A coding problem someone tried, solved or not."""

    __tablename__ = "dsa_problems"
    __table_args__ = (
        CheckConstraint("attempts BETWEEN 1 AND 100", name="attempts_range"),
        CheckConstraint("minutes BETWEEN 1 AND 1440", name="minutes_range"),
        Index("ix_dsa_problems_user_id_practiced_on", "user_id", "practiced_on"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(200))
    url: Mapped[str] = mapped_column(String(500), server_default="")
    topic: Mapped[str] = mapped_column(String(80))
    difficulty: Mapped[str] = mapped_column(String(10))
    attempts: Mapped[int]  # how many times a solution was submitted
    solved: Mapped[bool]
    minutes: Mapped[int | None]
    practiced_on: Mapped[date] = mapped_column(Date)
    notes: Mapped[str] = mapped_column(Text, server_default="")
