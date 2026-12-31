from datetime import date, datetime
from typing import Literal
from uuid import UUID

from app.schemas.application import ApplicationStatus, InterviewOutcome
from app.schemas.common import ResponseModel
from app.schemas.study import StudySummary


class PriorityItem(ResponseModel):
    """Something worth doing next, and the fact it is based on."""

    kind: Literal["goal", "project", "application", "skill", "study"]
    id: UUID | None  # what it is about, when there is one thing to open
    title: str
    reason: str


class ImprovedSkill(ResponseModel):
    id: UUID
    name: str
    from_level: int
    to_level: int


class ProjectProgress(ResponseModel):
    id: UUID
    name: str
    completed: bool
    tasks: list[str]
    milestones: list[str]


class SentApplication(ResponseModel):
    id: UUID
    company: str
    role: str


class ApplicationMove(ResponseModel):
    company: str
    status: ApplicationStatus


class ReportInterview(ResponseModel):
    company: str
    round_name: str
    scheduled_at: datetime
    outcome: InterviewOutcome


class Blocker(ResponseModel):
    date: date
    text: str


class WeeklyReport(ResponseModel):
    start: date
    end: date
    in_progress: bool
    study: StudySummary
    previous_seconds: int
    goals_done: list[str]
    goals_due: int
    goals_due_done: int
    problems_tried: int
    problems_solved: int
    skills: list[ImprovedSkill]
    evidence: list[str]
    projects: list[ProjectProgress]
    applications: list[SentApplication]
    moves: list[ApplicationMove]
    interviews: list[ReportInterview]
    blockers: list[Blocker]
    # Based on what is open today, so empty for weeks that are long over.
    priorities: list[PriorityItem]
