from collections.abc import Iterator
from uuid import UUID

from fastapi import APIRouter, status
from fastapi.responses import StreamingResponse

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.models import AssistantSuggestion, Conversation
from app.schemas.assistant import (
    AssistantStatus,
    ChatRequest,
    ConversationDetail,
    ConversationRead,
    ConversationUpdate,
    SuggestionRead,
)
from app.services import assistant, conversations

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.get("")
def read_status(user: CurrentUser, db: DbSession) -> AssistantStatus:
    return assistant.read_status(db, user)


@router.post("/chat", response_class=StreamingResponse)
def chat(body: ChatRequest, user: CurrentUser, db: DbSession) -> StreamingResponse:
    """The answer as it is written: one JSON object per line. See ChatEvent for the kinds."""
    events = assistant.ask(db, user, body.conversation_id, body.message)

    def lines() -> Iterator[str]:
        for event in events:
            yield event.model_dump_json() + "\n"

    return StreamingResponse(
        lines(),
        media_type="application/x-ndjson",
        # Asks servers in between to pass each line on instead of collecting them.
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.get("/conversations", response_model=list[ConversationRead])
def list_conversations(
    user: CurrentUser, db: DbSession, limit: Limit = 50, offset: Offset = 0
) -> list[Conversation]:
    return conversations.list_conversations(db, user.id, limit=limit, offset=offset)


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def read_conversation(conversation_id: UUID, user: CurrentUser, db: DbSession) -> Conversation:
    return conversations.get_conversation(db, user.id, conversation_id)


@router.patch("/conversations/{conversation_id}", response_model=ConversationRead)
def rename_conversation(
    conversation_id: UUID, body: ConversationUpdate, user: CurrentUser, db: DbSession
) -> Conversation:
    return conversations.rename_conversation(db, user.id, conversation_id, body.title)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: UUID, user: CurrentUser, db: DbSession) -> None:
    conversations.delete_conversation(db, user.id, conversation_id)


@router.post("/suggestions/{suggestion_id}/accept", response_model=SuggestionRead)
def accept_suggestion(suggestion_id: UUID, user: CurrentUser, db: DbSession) -> AssistantSuggestion:
    return conversations.accept_suggestion(db, user, suggestion_id)


@router.post("/suggestions/{suggestion_id}/dismiss", response_model=SuggestionRead)
def dismiss_suggestion(
    suggestion_id: UUID, user: CurrentUser, db: DbSession
) -> AssistantSuggestion:
    return conversations.dismiss_suggestion(db, user, suggestion_id)
