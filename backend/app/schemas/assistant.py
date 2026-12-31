from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.common import Priority, RequestModel, ResponseModel, Title
from app.schemas.goal import GoalCategory, Minutes
from app.schemas.project import ProjectCategory, ProjectName, TechStack

Source = Literal["today", "week", "progress", "skills", "projects", "applications"]
Question = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
ChatTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Summary = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]


class GoalSuggestion(RequestModel):
    """What the model may fill in. The rules are the same as for a goal someone types."""

    title: Title
    description: Summary = ""
    category: GoalCategory
    priority: Priority = Field(default=2, description="1 low, 2 medium, 3 high")
    estimated_minutes: Minutes | None = None
    due_date: date = Field(description="YYYY-MM-DD, today or later")


class ProjectSuggestion(RequestModel):
    name: ProjectName
    description: Summary = Field(description="What it does and which skill gap it closes")
    category: ProjectCategory
    tech_stack: TechStack = Field(default_factory=list)


class ChatRequest(RequestModel):
    conversation_id: UUID | None = None  # empty starts a new conversation
    message: Question


class ConversationUpdate(RequestModel):
    title: ChatTitle


class SuggestionRead(ResponseModel):
    id: UUID
    kind: Literal["goal", "project"]
    data: GoalSuggestion | ProjectSuggestion
    status: Literal["pending", "accepted", "dismissed"]
    created_item_id: UUID | None


class MessageRead(ResponseModel):
    id: UUID
    role: Literal["user", "assistant"]
    content: str
    sources: list[Source]
    created_at: datetime
    suggestions: list[SuggestionRead]


class ConversationRead(ResponseModel):
    id: UUID
    title: str
    updated_at: datetime


class ConversationDetail(ConversationRead):
    messages: list[MessageRead]


class AssistantStatus(ResponseModel):
    configured: bool
    questions_left: int
    questions_per_hour: int


# The answer is sent piece by piece, one of these per line.
class ReadingEvent(ResponseModel):
    type: Literal["reading"] = "reading"
    source: Source


class TextEvent(ResponseModel):
    type: Literal["text"] = "text"
    text: str


class DoneEvent(ResponseModel):
    type: Literal["done"] = "done"
    conversation_id: UUID


class ErrorEvent(ResponseModel):
    type: Literal["error"] = "error"
    detail: str


ChatEvent = ReadingEvent | TextEvent | DoneEvent | ErrorEvent
