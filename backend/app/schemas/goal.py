from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.common import LongText, RequestModel, ResponseModel

GoalCategory = Literal["learning", "coding", "project", "dsa", "applications", "personal"]
GoalView = Literal["today", "upcoming", "overdue", "completed"]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Priority = Annotated[int, Field(ge=1, le=3)]
Minutes = Annotated[int, Field(ge=1, le=1440)]


class GoalCreate(RequestModel):
    title: Title
    description: LongText = ""
    category: GoalCategory
    priority: Priority = 2
    estimated_minutes: Minutes | None = None
    due_date: date


class GoalUpdate(RequestModel):
    """Only the fields that are sent get changed."""

    title: Title = ""
    description: LongText = ""
    category: GoalCategory = "personal"
    priority: Priority = 2
    estimated_minutes: Minutes | None = None
    due_date: date = date.min
    completed: bool = False


class GoalRead(ResponseModel):
    id: UUID
    title: str
    description: str
    category: GoalCategory
    priority: int
    estimated_minutes: int | None
    due_date: date
    completed_at: datetime | None
