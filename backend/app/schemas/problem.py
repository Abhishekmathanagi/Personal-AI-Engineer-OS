from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field

from app.schemas.common import Link, LongText, Name, RequestModel, ResponseModel, Title
from app.schemas.study import DurationMinutes

Difficulty = Literal["easy", "medium", "hard"]
Attempts = Annotated[int, Field(ge=1, le=100)]


class ProblemCreate(RequestModel):
    title: Title
    url: Link = ""
    topic: Name
    difficulty: Difficulty
    attempts: Attempts = 1
    solved: bool
    minutes: DurationMinutes | None = None
    practiced_on: date
    notes: LongText = ""


class ProblemUpdate(RequestModel):
    """Only the fields that are sent get changed. Defaults here are never used."""

    title: Title = ""
    url: Link = ""
    topic: Name = ""
    difficulty: Difficulty = "easy"
    attempts: Attempts = 1
    solved: bool = False
    minutes: DurationMinutes | None = None
    practiced_on: date = date.min
    notes: LongText = ""


class ProblemRead(ResponseModel):
    id: UUID
    title: str
    url: str
    topic: str
    difficulty: Difficulty
    attempts: int
    solved: bool
    minutes: int | None
    practiced_on: date
    notes: str


class ProblemPage(ResponseModel):
    items: list[ProblemRead]
    total: int
    solved: int
    topics: list[str]
