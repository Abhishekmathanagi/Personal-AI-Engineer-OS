from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class NotificationRead(Base):
    """Remembers that a notification was read.

    The notifications themselves are worked out from goals, projects and applications, so
    finishing a goal removes its reminder without anyone having to delete a row.
    """

    __tablename__ = "notification_reads"

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    key: Mapped[str] = mapped_column(String(200), primary_key=True)
    read_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
