from uuid import UUID

from sqlalchemy import ForeignKey, Index, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Subject(TimestampMixin, Base):
    """A learning category, such as "DSA"."""

    __tablename__ = "subjects"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(80))
    position: Mapped[int] = mapped_column(server_default=text("0"))

    topics: Mapped[list["Topic"]] = relationship(
        back_populates="subject",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(Topic.position, Topic.name)",
    )


class Topic(TimestampMixin, Base):
    """A part of a subject, such as "Arrays". It belongs to whoever owns the subject."""

    __tablename__ = "topics"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    subject_id: Mapped[UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(80))
    position: Mapped[int] = mapped_column(server_default=text("0"))

    subject: Mapped[Subject] = relationship(back_populates="topics")


# No duplicates, ignoring upper and lower case. Also speeds up lookups by owner.
Index("uq_subjects_user_id_name", Subject.user_id, func.lower(Subject.name), unique=True)
Index("uq_topics_subject_id_name", Topic.subject_id, func.lower(Topic.name), unique=True)
