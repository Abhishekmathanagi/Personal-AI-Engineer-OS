from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from app.schemas.common import Link, LongText, Priority, RequestModel, ResponseModel, Title

ProjectCategory = Literal[
    "llm_app",
    "rag",
    "agents",
    "machine_learning",
    "deep_learning",
    "nlp",
    "computer_vision",
    "backend",
    "full_stack",
    "data",
    "other",
]
ProjectStatus = Literal["planning", "in_progress", "on_hold", "review", "completed", "archived"]
TaskStatus = Literal["todo", "in_progress", "review", "done"]
ProjectName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Technology = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
TechStack = Annotated[list[Technology], Field(max_length=20)]


class ProjectCreate(RequestModel):
    name: ProjectName
    description: LongText = ""
    category: ProjectCategory
    status: ProjectStatus = "planning"
    priority: Priority = 2
    tech_stack: TechStack = Field(default_factory=list)
    github_url: Link = ""
    live_url: Link = ""
    docs_url: Link = ""
    objectives: LongText = ""
    notes: LongText = ""
    start_date: date | None = None
    deadline: date | None = None


class ProjectUpdate(ProjectCreate):
    """Only the fields that are sent get changed."""

    name: ProjectName = ""
    category: ProjectCategory = "other"


class TaskCreate(RequestModel):
    title: Title
    description: LongText = ""
    status: TaskStatus = "todo"
    priority: Priority = 2
    due_date: date | None = None


class TaskUpdate(TaskCreate):
    title: Title = ""


class MilestoneCreate(RequestModel):
    title: Title
    due_date: date | None = None


class MilestoneUpdate(MilestoneCreate):
    title: Title = ""
    completed: bool = False


class TaskRead(ResponseModel):
    id: UUID
    title: str
    description: str
    status: TaskStatus
    priority: int
    due_date: date | None
    completed_at: datetime | None


class MilestoneRead(ResponseModel):
    id: UUID
    title: str
    due_date: date | None
    completed_at: datetime | None


class ProjectRead(ResponseModel):
    id: UUID
    name: str
    description: str
    category: ProjectCategory
    status: ProjectStatus
    priority: int
    tech_stack: list[str]
    github_url: str
    live_url: str
    docs_url: str
    start_date: date | None
    deadline: date | None
    completed_on: date | None
    tasks_done: int
    tasks_total: int
    created_at: datetime
    updated_at: datetime


class ProjectDetail(ProjectRead):
    objectives: str
    notes: str
    tasks: list[TaskRead]
    milestones: list[MilestoneRead]


class ProjectStats(ResponseModel):
    total: int
    active: int
    completed: int
    delayed: int
    average_days: int | None
