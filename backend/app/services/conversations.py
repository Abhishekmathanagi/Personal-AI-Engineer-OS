"""Saved chats, and what happens when someone accepts a suggestion."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core import clock
from app.core.clock import today_for
from app.core.errors import ConflictError, NotFoundError
from app.models import AssistantMessage, AssistantSuggestion, Conversation, User
from app.schemas.assistant import GoalSuggestion, ProjectSuggestion, Source
from app.schemas.goal import GoalCreate
from app.schemas.project import ProjectCreate
from app.services.goals import create_goal
from app.services.projects import create_project

TITLE_LENGTH = 60


def list_conversations(
    db: Session, user_id: UUID, *, limit: int, offset: int
) -> list[Conversation]:
    query = (
        select(Conversation)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.updated_at.desc(), Conversation.id)
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(query))


def get_conversation(db: Session, user_id: UUID, conversation_id: UUID) -> Conversation:
    query = (
        select(Conversation)
        .where(Conversation.id == conversation_id, Conversation.user_id == user_id)
        .options(selectinload(Conversation.messages).selectinload(AssistantMessage.suggestions))
    )
    conversation = db.scalar(query)
    if conversation is None:
        raise NotFoundError("That conversation doesn't exist.")
    return conversation


def rename_conversation(
    db: Session, user_id: UUID, conversation_id: UUID, title: str
) -> Conversation:
    conversation = get_conversation(db, user_id, conversation_id)
    conversation.title = title
    db.commit()
    return conversation


def delete_conversation(db: Session, user_id: UUID, conversation_id: UUID) -> None:
    """Goals and projects that were added from it stay."""
    db.delete(get_conversation(db, user_id, conversation_id))
    db.commit()


def save_exchange(
    db: Session,
    user: User,
    conversation_id: UUID | None,
    *,
    question: str,
    answer: str,
    sources: list[Source],
    suggestions: list[AssistantSuggestion],
) -> UUID:
    """Saves the question and its answer together, so there is never one without the other."""
    if conversation_id:
        conversation = get_conversation(db, user.id, conversation_id)
        conversation.updated_at = clock.now()
    else:
        conversation = Conversation(user_id=user.id, title=_title(question))
        db.add(conversation)
        db.flush()
    db.add(AssistantMessage(conversation_id=conversation.id, role="user", content=question))
    db.flush()  # gives the question the lower position
    db.add(
        AssistantMessage(
            conversation_id=conversation.id,
            role="assistant",
            content=answer,
            sources=sources,
            suggestions=suggestions,
        )
    )
    db.commit()
    return conversation.id


def _title(question: str) -> str:
    line = " ".join(question.split())
    return line if len(line) <= TITLE_LENGTH else line[: TITLE_LENGTH - 1].rstrip() + "…"


def accept_suggestion(db: Session, user: User, suggestion_id: UUID) -> AssistantSuggestion:
    """The only place where something the model wrote becomes real data: after a click."""
    suggestion = _get_suggestion(db, user, suggestion_id)
    if suggestion.status == "accepted":
        return suggestion  # a second click changes nothing
    if suggestion.status == "dismissed":
        raise ConflictError("That suggestion was dismissed.")
    # Saved in the same step as the new item, so two quick clicks can't add it twice.
    suggestion.status = "accepted"
    if suggestion.kind == "goal":
        goal = GoalSuggestion.model_validate(suggestion.data)
        goal.due_date = max(goal.due_date, today_for(user))  # it may have been waiting for days
        suggestion.created_item_id = create_goal(db, user.id, GoalCreate(**goal.model_dump())).id
    else:
        project = ProjectSuggestion.model_validate(suggestion.data)
        suggestion.created_item_id = create_project(
            db, user, ProjectCreate(**project.model_dump())
        ).id
    db.commit()
    return suggestion


def dismiss_suggestion(db: Session, user: User, suggestion_id: UUID) -> AssistantSuggestion:
    suggestion = _get_suggestion(db, user, suggestion_id)
    if suggestion.status == "accepted":
        raise ConflictError("That was already added.")
    suggestion.status = "dismissed"
    db.commit()
    return suggestion


def _get_suggestion(db: Session, user: User, suggestion_id: UUID) -> AssistantSuggestion:
    suggestion = db.scalar(
        select(AssistantSuggestion)
        .where(AssistantSuggestion.id == suggestion_id, AssistantSuggestion.user_id == user.id)
        .with_for_update()
    )
    if suggestion is None:
        raise NotFoundError("That suggestion doesn't exist.")
    return suggestion
