from datetime import datetime
from uuid import UUID

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin
from app.models.subject import Subject, Topic


class StudySession(TimestampMixin, Base):
    """Time spent studying. While ended_at is empty, this is the running timer."""

    __tablename__ = "study_sessions"
    __table_args__ = (
        CheckConstraint("ended_at IS NULL OR ended_at >= started_at", name="ends_after_start"),
        CheckConstraint("paused_seconds >= 0", name="paused_not_negative"),
        CheckConstraint("duration_seconds BETWEEN 0 AND 86400", name="duration_range"),
        CheckConstraint("understanding BETWEEN 1 AND 5", name="understanding_range"),
        CheckConstraint(
            "(ended_at IS NULL) = (duration_seconds IS NULL)", name="finished_has_duration"
        ),
        # The database itself guarantees one running timer per person.
        Index(
            "uq_study_sessions_running",
            "user_id",
            unique=True,
            postgresql_where=text("ended_at IS NULL"),
        ),
        Index("ix_study_sessions_user_id_started_at", "user_id", "started_at"),
        Index("ix_study_sessions_subject_id", "subject_id"),
        Index("ix_study_sessions_topic_id", "topic_id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # No cascade here: deleting a subject must never erase study history.
    subject_id: Mapped[UUID] = mapped_column(ForeignKey("subjects.id"))
    topic_id: Mapped[UUID | None] = mapped_column(ForeignKey("topics.id"))
    session_type: Mapped[str] = mapped_column(String(20))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    paused_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    paused_seconds: Mapped[int] = mapped_column(server_default=text("0"))
    duration_seconds: Mapped[int | None]  # time studied, without pauses
    learned: Mapped[str] = mapped_column(Text, server_default="")
    output: Mapped[str] = mapped_column(Text, server_default="")
    understanding: Mapped[int | None]

    subject: Mapped[Subject] = relationship(lazy="joined", innerjoin=True)
    topic: Mapped[Topic | None] = relationship(lazy="joined")
