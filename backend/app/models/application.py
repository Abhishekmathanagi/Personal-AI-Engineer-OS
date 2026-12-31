from datetime import date, datetime
from uuid import UUID

from sqlalchemy import Date, DateTime, ForeignKey, Index, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class JobApplication(TimestampMixin, Base):
    __tablename__ = "job_applications"
    __table_args__ = (Index("ix_job_applications_user_id_status", "user_id", "status"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    company: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(20))
    job_description: Mapped[str] = mapped_column(Text, server_default="")
    url: Mapped[str] = mapped_column(String(500), server_default="")
    location: Mapped[str] = mapped_column(String(120), server_default="")
    work_mode: Mapped[str | None] = mapped_column(String(10))
    salary_range: Mapped[str] = mapped_column(String(80), server_default="")
    applied_on: Mapped[date | None] = mapped_column(Date)
    follow_up_on: Mapped[date | None] = mapped_column(Date)
    resume_version: Mapped[str] = mapped_column(String(80), server_default="")
    recruiter: Mapped[str] = mapped_column(String(120), server_default="")
    contact: Mapped[str] = mapped_column(String(200), server_default="")
    notes: Mapped[str] = mapped_column(Text, server_default="")

    events: Mapped[list["ApplicationEvent"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ApplicationEvent.occurred_at",
    )
    interviews: Mapped[list["Interview"]] = relationship(
        back_populates="application",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Interview.scheduled_at",
    )


class ApplicationEvent(Base):
    """When an application reached a stage. Rates are counted from these."""

    __tablename__ = "application_events"
    __table_args__ = (UniqueConstraint("application_id", "status"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    application_id: Mapped[UUID] = mapped_column(
        ForeignKey("job_applications.id", ondelete="CASCADE")
    )
    status: Mapped[str] = mapped_column(String(20))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Interview(TimestampMixin, Base):
    __tablename__ = "interviews"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    application_id: Mapped[UUID] = mapped_column(
        ForeignKey("job_applications.id", ondelete="CASCADE"), index=True
    )
    round_name: Mapped[str] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(20))
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    topics: Mapped[str] = mapped_column(Text, server_default="")
    questions: Mapped[str] = mapped_column(Text, server_default="")
    feedback: Mapped[str] = mapped_column(Text, server_default="")
    outcome: Mapped[str] = mapped_column(String(20))

    application: Mapped[JobApplication] = relationship(back_populates="interviews")
