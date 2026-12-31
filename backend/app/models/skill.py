from datetime import date, datetime
from uuid import UUID

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin
from app.models.project import Project

FIRST_LEVEL = 1

# The highest level each kind of practical work can prove.
EVIDENCE_LEVELS = {"exercise": 2, "feature": 3, "debugging": 4, "project": 4, "real_world": 5}


class Skill(TimestampMixin, Base):
    """A technical skill. Its level can only be as high as its evidence supports."""

    __tablename__ = "skills"
    __table_args__ = (
        CheckConstraint("level BETWEEN 1 AND 5", name="level_range"),
        CheckConstraint("target_level BETWEEN 1 AND 5", name="target_level_range"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(20))
    level: Mapped[int] = mapped_column(default=FIRST_LEVEL, server_default=text("1"))
    target_level: Mapped[int]
    description: Mapped[str] = mapped_column(Text, server_default="")
    resources: Mapped[str] = mapped_column(Text, server_default="")
    notes: Mapped[str] = mapped_column(Text, server_default="")
    next_step: Mapped[str] = mapped_column(String(200), server_default="")
    last_practiced_on: Mapped[date | None] = mapped_column(Date)

    evidence: Mapped[list["SkillEvidence"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(SkillEvidence.happened_on.desc(), SkillEvidence.created_at.desc())",
    )
    level_changes: Mapped[list["SkillLevelChange"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="SkillLevelChange.changed_at.desc()",
    )

    @property
    def supported_level(self) -> int:
        return max((EVIDENCE_LEVELS[item.kind] for item in self.evidence), default=FIRST_LEVEL)


class SkillEvidence(TimestampMixin, Base):
    """Practical work that proves a skill."""

    __tablename__ = "skill_evidence"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    skill_id: Mapped[UUID] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"), index=True
    )
    kind: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(200))
    url: Mapped[str] = mapped_column(String(500), server_default="")
    note: Mapped[str] = mapped_column(Text, server_default="")
    happened_on: Mapped[date] = mapped_column(Date)

    project: Mapped[Project | None] = relationship(lazy="joined")


class SkillLevelChange(Base):
    __tablename__ = "skill_level_changes"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    skill_id: Mapped[UUID] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    from_level: Mapped[int]
    to_level: Mapped[int]
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


Index("uq_skills_user_id_name", Skill.user_id, func.lower(Skill.name), unique=True)
