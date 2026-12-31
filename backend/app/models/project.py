from datetime import date, datetime
from uuid import UUID

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Project(TimestampMixin, Base):
    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint("priority BETWEEN 1 AND 3", name="priority_range"),
        CheckConstraint("deadline >= start_date", name="deadline_after_start"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, server_default="")
    category: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20))
    priority: Mapped[int]  # 1 low, 2 medium, 3 high
    tech_stack: Mapped[list[str]] = mapped_column(ARRAY(String(40)), server_default="{}")
    github_url: Mapped[str] = mapped_column(String(500), server_default="")
    live_url: Mapped[str] = mapped_column(String(500), server_default="")
    docs_url: Mapped[str] = mapped_column(String(500), server_default="")
    objectives: Mapped[str] = mapped_column(Text, server_default="")
    notes: Mapped[str] = mapped_column(Text, server_default="")
    start_date: Mapped[date | None] = mapped_column(Date)
    deadline: Mapped[date | None] = mapped_column(Date)
    completed_on: Mapped[date | None] = mapped_column(Date)

    # Most important first inside each board column.
    tasks: Mapped[list["ProjectTask"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(ProjectTask.priority.desc(), ProjectTask.due_date, ProjectTask.created_at)",
    )
    milestones: Mapped[list["ProjectMilestone"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(ProjectMilestone.due_date, ProjectMilestone.created_at)",
    )

    @property
    def tasks_total(self) -> int:
        return len(self.tasks)

    @property
    def tasks_done(self) -> int:
        return sum(task.completed_at is not None for task in self.tasks)


class ProjectTask(TimestampMixin, Base):
    __tablename__ = "project_tasks"
    __table_args__ = (
        CheckConstraint("priority BETWEEN 1 AND 3", name="priority_range"),
        CheckConstraint("(status = 'done') = (completed_at IS NOT NULL)", name="done_has_time"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, server_default="")
    status: Mapped[str] = mapped_column(String(20))
    priority: Mapped[int]
    due_date: Mapped[date | None] = mapped_column(Date)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ProjectMilestone(TimestampMixin, Base):
    __tablename__ = "project_milestones"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(200))
    due_date: Mapped[date | None] = mapped_column(Date)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
