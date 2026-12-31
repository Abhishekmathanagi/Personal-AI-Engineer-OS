from datetime import date
from uuid import UUID

from app.schemas.common import ResponseModel
from app.schemas.problem import Difficulty
from app.schemas.study import DaySeconds, TopicSeconds


class Compared(ResponseModel):
    """A total, and the same total for the period just before."""

    current: int
    previous: int


class DayCount(ResponseModel):
    date: date
    count: int


class LearningAnalytics(ResponseModel):
    seconds: Compared
    active_days: int
    days: list[DaySeconds]
    top_topics: list[TopicSeconds]
    goals_due: int
    goals_due_done: int


class DifficultyResult(ResponseModel):
    difficulty: Difficulty
    tried: int
    solved: int


class TopicResult(ResponseModel):
    topic: str
    tried: int
    solved: int


class DsaAnalytics(ResponseModel):
    solved: Compared
    tried: int
    attempts: int
    # Solved problems out of all attempts. Empty until there are enough problems.
    accuracy: int | None
    tried_needed_for_accuracy: int
    difficulties: list[DifficultyResult]
    topics: list[TopicResult]


class CompletedProject(ResponseModel):
    id: UUID
    name: str
    completed_on: date


class ProjectAnalytics(ResponseModel):
    tasks_done: Compared
    milestones_reached: int
    completed: list[CompletedProject]
    tasks_by_day: list[DayCount]


class JobAnalytics(ResponseModel):
    sent: Compared
    assessments: int
    interviews: int
    offers: int
    rejections: int
    sent_by_day: list[DayCount]


class Analytics(ResponseModel):
    start: date
    end: date
    days: int
    learning: LearningAnalytics
    dsa: DsaAnalytics
    projects: ProjectAnalytics
    jobs: JobAnalytics
