from datetime import date, datetime
from typing import Literal

from app.schemas.common import ResponseModel
from app.schemas.goal import GoalRead
from app.schemas.study import DaySeconds


class ActivityDay(ResponseModel):
    date: date
    study_seconds: int
    goals_completed: int


class ActivityItem(ResponseModel):
    kind: Literal["study", "goal", "review", "skill", "project", "application"]
    title: str
    seconds: int | None
    at: datetime


class Dashboard(ResponseModel):
    today: date
    study_seconds_today: int
    study_seconds_yesterday: int
    study_seconds_week: int
    study_seconds_previous_week: int
    goals_done_today: int
    goals_total_today: int
    current_streak: int
    longest_streak: int
    week: list[DaySeconds]
    activity: list[ActivityDay]
    recent: list[ActivityItem]
    upcoming: list[GoalRead]
