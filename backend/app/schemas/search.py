from datetime import date
from typing import Literal
from uuid import UUID

from app.schemas.common import ResponseModel


class SearchResult(ResponseModel):
    kind: Literal["goal", "task", "skill", "project", "application", "session", "problem"]
    id: UUID
    project_id: UUID | None = None  # only tasks have one
    title: str
    detail: str
    day: date | None = None
