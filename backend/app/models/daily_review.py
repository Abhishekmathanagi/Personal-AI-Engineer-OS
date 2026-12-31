from datetime import date
from uuid import UUID

from sqlalchemy import Date, ForeignKey, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class DailyReview(TimestampMixin, Base):
    """Answers to the five end-of-day questions. One per day."""

    __tablename__ = "daily_reviews"
    __table_args__ = (UniqueConstraint("user_id", "review_date"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    review_date: Mapped[date] = mapped_column(Date)
    accomplished: Mapped[str] = mapped_column(Text, server_default="")
    missed: Mapped[str] = mapped_column(Text, server_default="")
    blocker: Mapped[str] = mapped_column(Text, server_default="")
    learned: Mapped[str] = mapped_column(Text, server_default="")
    improve: Mapped[str] = mapped_column(Text, server_default="")
