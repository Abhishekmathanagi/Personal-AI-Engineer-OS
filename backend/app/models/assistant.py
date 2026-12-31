from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import BigInteger, DateTime, ForeignKey, Identity, Index, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Conversation(TimestampMixin, Base):
    __tablename__ = "conversations"
    __table_args__ = (Index("ix_conversations_user_id_updated_at", "user_id", "updated_at"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(80))

    messages: Mapped[list["AssistantMessage"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="AssistantMessage.position"
    )


class AssistantMessage(Base):
    """A question or an answer. Both are saved together, once the answer is complete."""

    __tablename__ = "assistant_messages"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    # Times can be equal, so a counter keeps the question before its answer.
    position: Mapped[int] = mapped_column(BigInteger, Identity())
    conversation_id: Mapped[UUID] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(10))
    content: Mapped[str] = mapped_column(Text)
    # Which kinds of saved data were read for this answer. The app writes this, not the model.
    sources: Mapped[list[str]] = mapped_column(ARRAY(String(20)), server_default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    suggestions: Mapped[list["AssistantSuggestion"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="AssistantSuggestion.position"
    )


class AssistantSuggestion(Base):
    """Something the assistant wants to add. It does nothing until the user accepts it."""

    __tablename__ = "assistant_suggestions"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    position: Mapped[int] = mapped_column(BigInteger, Identity())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    message_id: Mapped[UUID] = mapped_column(
        ForeignKey("assistant_messages.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[str] = mapped_column(String(10))
    data: Mapped[dict[str, Any]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(10), default="pending", server_default="pending")
    created_item_id: Mapped[UUID | None]


class AssistantRun(Base):
    """One question sent to the model. Limits count these, so deleting a chat can't reset them."""

    __tablename__ = "assistant_runs"
    __table_args__ = (Index("ix_assistant_runs_user_id_started_at", "user_id", "started_at"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    model: Mapped[str] = mapped_column(String(80))
    status: Mapped[str] = mapped_column(String(10), default="started", server_default="started")
    steps: Mapped[int] = mapped_column(default=0, server_default="0")
    input_tokens: Mapped[int] = mapped_column(default=0, server_default="0")
    output_tokens: Mapped[int] = mapped_column(default=0, server_default="0")
    milliseconds: Mapped[int] = mapped_column(default=0, server_default="0")
