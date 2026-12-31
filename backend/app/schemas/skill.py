from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.common import Link, LongText, Name, RequestModel, ResponseModel, Title

SkillCategory = Literal[
    "programming",
    "ai_engineering",
    "machine_learning",
    "generative_ai",
    "backend",
    "frontend",
    "databases",
    "devops",
    "cloud",
    "dsa",
]
EvidenceKind = Literal["exercise", "feature", "debugging", "project", "real_world"]
Level = Annotated[int, Field(ge=1, le=5)]
NextStep = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]


class SkillCreate(RequestModel):
    """There is no level here: a new skill starts at Beginner until evidence is added."""

    name: Name
    category: SkillCategory
    target_level: Level = 3
    description: LongText = ""
    resources: LongText = ""
    notes: LongText = ""
    next_step: NextStep = ""


class SkillUpdate(RequestModel):
    """Only the fields that are sent get changed."""

    name: Name = ""
    category: SkillCategory = "programming"
    level: Level = 1
    target_level: Level = 1
    description: LongText = ""
    resources: LongText = ""
    notes: LongText = ""
    next_step: NextStep = ""
    last_practiced_on: date | None = None


class EvidenceCreate(RequestModel):
    kind: EvidenceKind
    title: Title
    url: Link = ""
    note: LongText = ""
    happened_on: date
    project_id: UUID | None = None


class EvidenceProject(ResponseModel):
    id: UUID
    name: str


class EvidenceRead(ResponseModel):
    id: UUID
    kind: EvidenceKind
    title: str
    url: str
    note: str
    happened_on: date
    project: EvidenceProject | None


class LevelChangeRead(ResponseModel):
    from_level: int
    to_level: int
    changed_at: datetime


class SkillRead(ResponseModel):
    id: UUID
    name: str
    category: SkillCategory
    level: int
    target_level: int
    supported_level: int
    description: str
    resources: str
    notes: str
    next_step: str
    last_practiced_on: date | None
    evidence: list[EvidenceRead]
    level_changes: list[LevelChangeRead]
