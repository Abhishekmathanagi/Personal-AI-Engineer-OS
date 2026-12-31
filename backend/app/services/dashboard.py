from collections.abc import Iterable
from datetime import date, timedelta
from itertools import pairwise

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.models import (
    ApplicationEvent,
    DailyReview,
    Goal,
    JobApplication,
    Project,
    ProjectTask,
    Skill,
    SkillLevelChange,
    StudySession,
    User,
)
from app.schemas.dashboard import ActivityDay, ActivityItem, Dashboard
from app.schemas.goal import GoalRead
from app.services.goals import completed_on, goals_for_today, list_goals
from app.services.skills import LEVEL_NAMES
from app.services.study import seconds_by_day, study_day

HEATMAP_DAYS = 53 * 7
RECENT_ITEMS = 6
UPCOMING_ITEMS = 4
ONE_DAY = timedelta(days=1)


def calculate_streaks(active_days: Iterable[date], today: date) -> tuple[int, int]:
    """Current and longest run of active days. Today still counts as open until it is over."""
    days = sorted(set(active_days))
    if not days:
        return 0, 0
    runs = [1]
    for previous, day in pairwise(days):
        if day - previous == ONE_DAY:
            runs[-1] += 1
        else:
            runs.append(1)
    current = runs[-1] if days[-1] >= today - ONE_DAY else 0
    return current, max(runs)


def build_dashboard(db: Session, user: User) -> Dashboard:
    today = today_for(user)
    activity = _activity_by_day(db, user, today)
    by_date = {item.date: item.study_seconds for item in activity}

    def studied(first_day_ago: int, last_day_ago: int) -> int:
        return sum(
            by_date.get(today - timedelta(days=ago), 0)
            for ago in range(first_day_ago, last_day_ago + 1)
        )

    done, total = db.execute(
        select(func.count(Goal.completed_at), func.count(Goal.id)).where(
            Goal.user_id == user.id, goals_for_today(user)
        )
    ).one()
    current_streak, longest_streak = calculate_streaks(by_date, today)
    heatmap_start = today - timedelta(days=HEATMAP_DAYS - 1)
    upcoming = list_goals(
        db, user, view="upcoming", start=None, end=None, limit=UPCOMING_ITEMS, offset=0
    )
    return Dashboard(
        today=today,
        study_seconds_today=studied(0, 0),
        study_seconds_yesterday=studied(1, 1),
        study_seconds_week=studied(0, 6),
        study_seconds_previous_week=studied(7, 13),
        goals_done_today=done,
        goals_total_today=total,
        current_streak=current_streak,
        longest_streak=longest_streak,
        week=seconds_by_day(db, user, today - timedelta(days=6), today),
        activity=[item for item in activity if item.date >= heatmap_start],
        recent=_recent_activity(db, user),
        upcoming=[GoalRead.model_validate(goal) for goal in upcoming],
    )


def _activity_by_day(db: Session, user: User, today: date) -> list[ActivityDay]:
    """Every day with a finished study session or a completed goal."""
    day = study_day(user)
    study: dict[date, int] = {
        row[0]: row[1]
        for row in db.execute(
            select(day, func.coalesce(func.sum(StudySession.duration_seconds), 0))
            .where(StudySession.user_id == user.id, StudySession.ended_at.is_not(None))
            .group_by(day)
        )
    }
    done_on = completed_on(user)
    goals: dict[date, int] = {
        row[0]: row[1]
        for row in db.execute(
            select(done_on, func.count())
            .where(Goal.user_id == user.id, Goal.completed_at.is_not(None))
            .group_by(done_on)
        )
    }
    # Changing timezone can push something recorded today into "tomorrow". Leave that out.
    days = sorted(item for item in study.keys() | goals.keys() if item <= today)
    return [
        ActivityDay(date=d, study_seconds=study.get(d, 0), goals_completed=goals.get(d, 0))
        for d in days
    ]


def _recent_activity(db: Session, user: User) -> list[ActivityItem]:
    sessions = db.scalars(
        select(StudySession)
        .where(StudySession.user_id == user.id, StudySession.ended_at.is_not(None))
        .order_by(StudySession.ended_at.desc())
        .limit(RECENT_ITEMS)
    )
    goals = db.scalars(
        select(Goal)
        .where(Goal.user_id == user.id, Goal.completed_at.is_not(None))
        .order_by(Goal.completed_at.desc())
        .limit(RECENT_ITEMS)
    )
    reviews = db.scalars(
        select(DailyReview)
        .where(DailyReview.user_id == user.id)
        .order_by(DailyReview.created_at.desc())
        .limit(RECENT_ITEMS)
    )
    items = [
        ActivityItem(
            kind="study",
            title=session.topic.name if session.topic else session.subject.name,
            seconds=session.duration_seconds,
            at=session.ended_at,
        )
        for session in sessions
        if session.ended_at
    ]
    items += [
        ActivityItem(kind="goal", title=goal.title, seconds=None, at=goal.completed_at)
        for goal in goals
        if goal.completed_at
    ]
    items += [
        ActivityItem(kind="review", title="Daily review", seconds=None, at=review.created_at)
        for review in reviews
    ]
    return sorted(items + _recent_career(db, user), key=lambda item: item.at, reverse=True)[
        :RECENT_ITEMS
    ]


def _recent_career(db: Session, user: User) -> list[ActivityItem]:
    level_ups = db.execute(
        select(Skill.name, SkillLevelChange.to_level, SkillLevelChange.changed_at)
        .join(Skill, Skill.id == SkillLevelChange.skill_id)
        .where(
            Skill.user_id == user.id,
            SkillLevelChange.to_level > SkillLevelChange.from_level,
        )
        .order_by(SkillLevelChange.changed_at.desc())
        .limit(RECENT_ITEMS)
    )
    tasks = db.execute(
        select(ProjectTask.title, Project.name, ProjectTask.completed_at)
        .join(Project, Project.id == ProjectTask.project_id)
        .where(Project.user_id == user.id, ProjectTask.completed_at.is_not(None))
        .order_by(ProjectTask.completed_at.desc())
        .limit(RECENT_ITEMS)
    )
    events = db.execute(
        select(JobApplication.company, ApplicationEvent.status, ApplicationEvent.occurred_at)
        .join(JobApplication, JobApplication.id == ApplicationEvent.application_id)
        .where(JobApplication.user_id == user.id)
        .order_by(ApplicationEvent.occurred_at.desc())
        .limit(RECENT_ITEMS)
    )
    return [
        *(
            ActivityItem(
                kind="skill", title=f"{name} to {LEVEL_NAMES[level]}", seconds=None, at=changed_at
            )
            for name, level, changed_at in level_ups
        ),
        *(
            ActivityItem(kind="project", title=f"{title} ({name})", seconds=None, at=completed_at)
            for title, name, completed_at in tasks
        ),
        *(
            ActivityItem(
                kind="application",
                title=f"{company} to {status.capitalize()}",
                seconds=None,
                at=occurred_at,
            )
            for company, status, occurred_at in events
        ),
    ]
