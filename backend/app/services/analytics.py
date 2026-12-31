"""Totals for any period, each compared with the period of the same length before it."""

from datetime import date, timedelta
from typing import NamedTuple

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import (
    ApplicationEvent,
    DsaProblem,
    Goal,
    JobApplication,
    Project,
    ProjectMilestone,
    ProjectTask,
    User,
)
from app.schemas.analytics import (
    Analytics,
    Compared,
    CompletedProject,
    DayCount,
    DifficultyResult,
    DsaAnalytics,
    JobAnalytics,
    LearningAnalytics,
    ProjectAnalytics,
    TopicResult,
)
from app.schemas.problem import Difficulty
from app.services.common import local_day, percent, refuse_future
from app.services.study import seconds_by_day, summarize

MAX_DAYS = 3 * 366
TRIED_NEEDED_FOR_ACCURACY = 5
TOPICS_SHOWN = 8
DIFFICULTIES: tuple[Difficulty, ...] = ("easy", "medium", "hard")
Filter = ColumnElement[bool]
Day = ColumnElement[date] | ColumnElement[date | None]


class Period(NamedTuple):
    start: date
    end: date

    @property
    def days(self) -> int:
        return (self.end - self.start).days + 1

    @property
    def before(self) -> "Period":
        length = timedelta(days=self.days)
        return Period(self.start - length, self.end - length)


def build_analytics(db: Session, user: User, start: date, end: date) -> Analytics:
    if start > end:
        raise AppError("The start date is after the end date.")
    refuse_future(user, end)
    period = Period(start, end)
    if period.days > MAX_DAYS:
        raise AppError("Choose a period of three years or less.")
    return Analytics(
        start=start,
        end=end,
        days=period.days,
        learning=_learning(db, user, period),
        dsa=_dsa(db, user, period),
        projects=_projects(db, user, period),
        jobs=_jobs(db, user, period),
    )


def count_in(db: Session, day: Day, period: Period, *filters: Filter) -> int:
    return db.scalar(select(func.count()).where(day.between(*period), *filters)) or 0


def _compare(db: Session, day: Day, period: Period, *filters: Filter) -> Compared:
    return Compared(
        current=count_in(db, day, period, *filters),
        previous=count_in(db, day, period.before, *filters),
    )


def _by_day(db: Session, day: Day, period: Period, *filters: Filter) -> list[DayCount]:
    rows = db.execute(
        select(day, func.count()).where(day.between(*period), *filters).group_by(day).order_by(day)
    )
    return [DayCount(date=row[0], count=row[1]) for row in rows]


def _learning(db: Session, user: User, period: Period) -> LearningAnalytics:
    summary = summarize(db, user, *period)
    previous = seconds_by_day(db, user, *period.before)
    due = Goal.due_date.expression
    mine = Goal.user_id == user.id
    return LearningAnalytics(
        seconds=Compared(
            current=summary.total_seconds, previous=sum(day.seconds for day in previous)
        ),
        active_days=summary.active_days,
        days=summary.days,
        top_topics=summary.top_topics,
        goals_due=count_in(db, due, period, mine),
        goals_due_done=count_in(db, due, period, mine, Goal.completed_at.is_not(None)),
    )


def _dsa(db: Session, user: User, period: Period) -> DsaAnalytics:
    mine = DsaProblem.user_id == user.id
    in_period = DsaProblem.practiced_on.between(*period)
    solved_count = func.count().filter(DsaProblem.solved)
    by_difficulty = {
        row[0]: (row[1], row[2], row[3])
        for row in db.execute(
            select(DsaProblem.difficulty, func.count(), solved_count, func.sum(DsaProblem.attempts))
            .where(mine, in_period)
            .group_by(DsaProblem.difficulty)
        )
    }
    topics = db.execute(
        select(DsaProblem.topic, func.count(), solved_count)
        .where(mine, in_period)
        .group_by(DsaProblem.topic)
        .order_by(func.count().desc(), DsaProblem.topic)
        .limit(TOPICS_SHOWN)
    )
    tried = sum(row[0] for row in by_difficulty.values())
    solved = sum(row[1] for row in by_difficulty.values())
    attempts = sum(row[2] for row in by_difficulty.values())
    return DsaAnalytics(
        solved=Compared(
            current=solved,
            previous=count_in(
                db,
                DsaProblem.practiced_on.expression,
                period.before,
                mine,
                DsaProblem.solved.is_(True),
            ),
        ),
        tried=tried,
        attempts=attempts,
        accuracy=percent(solved, attempts, enough=tried >= TRIED_NEEDED_FOR_ACCURACY),
        tried_needed_for_accuracy=TRIED_NEEDED_FOR_ACCURACY,
        difficulties=[
            DifficultyResult(
                difficulty=difficulty,
                tried=by_difficulty.get(difficulty, (0, 0, 0))[0],
                solved=by_difficulty.get(difficulty, (0, 0, 0))[1],
            )
            for difficulty in DIFFICULTIES
        ],
        topics=[TopicResult(topic=t, tried=n, solved=s) for t, n, s in topics],
    )


def _projects(db: Session, user: User, period: Period) -> ProjectAnalytics:
    my_projects = select(Project.id).where(Project.user_id == user.id)
    task_day = local_day(user, ProjectTask.completed_at)
    my_tasks = ProjectTask.project_id.in_(my_projects)
    completed = db.scalars(
        select(Project)
        .where(Project.user_id == user.id, Project.completed_on.between(*period))
        .order_by(Project.completed_on.desc())
    )
    return ProjectAnalytics(
        tasks_done=_compare(db, task_day, period, my_tasks),
        milestones_reached=count_in(
            db,
            local_day(user, ProjectMilestone.completed_at),
            period,
            ProjectMilestone.project_id.in_(my_projects),
        ),
        completed=[CompletedProject.model_validate(project) for project in completed],
        tasks_by_day=_by_day(db, task_day, period, my_tasks),
    )


def _jobs(db: Session, user: User, period: Period) -> JobAnalytics:
    sent_day = JobApplication.applied_on.expression
    mine = JobApplication.user_id == user.id
    rows = db.execute(
        select(ApplicationEvent.status, func.count())
        .join(JobApplication, JobApplication.id == ApplicationEvent.application_id)
        .where(mine, local_day(user, ApplicationEvent.occurred_at).between(*period))
        .group_by(ApplicationEvent.status)
    )
    reached = {row[0]: row[1] for row in rows}
    return JobAnalytics(
        sent=_compare(db, sent_day, period, mine),
        assessments=reached.get("assessment", 0),
        interviews=reached.get("interview", 0),
        offers=reached.get("offer", 0),
        rejections=reached.get("rejected", 0),
        sent_by_day=_by_day(db, sent_day, period, mine),
    )
