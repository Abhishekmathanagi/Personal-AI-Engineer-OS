"""Suggests what to do next with fixed rules. Every suggestion says which fact it comes from."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.models import Skill, User
from app.schemas.report import PriorityItem
from app.services.applications import agenda
from app.services.common import relative_day
from app.services.goals import goals_due_by
from app.services.projects import projects_due_by
from app.services.skills import LEVEL_NAMES
from app.services.study import seconds_by_day

MAX_ITEMS = 6
EACH = 2
LOOK_AHEAD = timedelta(days=7)
PRACTICE_GAP = timedelta(days=14)
STUDY_DROP = 0.7  # below 70% of the week before
ENOUGH_STUDY = 60 * 60


def suggest_priorities(db: Session, user: User) -> list[PriorityItem]:
    """Most urgent first: dates that can't move, then late work, then slow habits."""
    return [
        *_interviews(db, user),
        *_late_goals(db, user),
        *_projects(db, user),
        *_follow_ups(db, user),
        *_skill(db, user),
        *_study(db, user),
    ][:MAX_ITEMS]


def _interviews(db: Session, user: User) -> list[PriorityItem]:
    today = today_for(user)
    return [
        PriorityItem(
            kind="application",
            id=item.application_id,
            title=f"Prepare for {item.round_name} at {item.company}",
            reason=f"The interview is {relative_day(item.day, today)}.",
        )
        for item in agenda(db, user)
        if item.kind == "interview" and item.day <= today + LOOK_AHEAD
    ][:EACH]


def _follow_ups(db: Session, user: User) -> list[PriorityItem]:
    today = today_for(user)
    return [
        PriorityItem(
            kind="application",
            id=item.application_id,
            title=f"Follow up with {item.company}",
            reason=(
                f"The follow-up date {'was' if item.day < today else 'is'} "
                f"{relative_day(item.day, today)}."
            ),
        )
        for item in agenda(db, user)
        if item.kind == "follow_up" and item.day <= today + LOOK_AHEAD
    ][:EACH]


def _late_goals(db: Session, user: User) -> list[PriorityItem]:
    today = today_for(user)
    goals = goals_due_by(db, user.id, today - timedelta(days=1), limit=EACH)
    return [
        PriorityItem(
            kind="goal",
            id=goal.id,
            title=goal.title,
            reason=f"This goal was due {relative_day(goal.due_date, today)}.",
        )
        for goal in goals
    ]


def _projects(db: Session, user: User) -> list[PriorityItem]:
    today = today_for(user)
    return [
        PriorityItem(
            kind="project",
            id=project.id,
            title=f"Move {project.name} forward",
            reason=(
                f"The deadline {'was' if project.deadline < today else 'is'} "
                f"{relative_day(project.deadline, today)}, "
                f"with {project.tasks_done} of {project.tasks_total} tasks done."
            ),
        )
        for project in projects_due_by(db, user.id, today + LOOK_AHEAD, limit=EACH)
        if project.deadline
    ]


def _skill(db: Session, user: User) -> list[PriorityItem]:
    """The skill furthest from its target that hasn't been practiced lately."""
    today = today_for(user)
    skill = db.scalar(
        select(Skill)
        .where(
            Skill.user_id == user.id,
            Skill.level < Skill.target_level,
            Skill.last_practiced_on.is_(None) | (Skill.last_practiced_on < today - PRACTICE_GAP),
        )
        .order_by((Skill.target_level - Skill.level).desc(), Skill.name)
        .limit(1)
    )
    if skill is None:
        return []
    last = skill.last_practiced_on
    practiced = (
        f"You last practiced it {relative_day(last, today)}."
        if last
        else "You haven't practiced it yet."
    )
    return [
        PriorityItem(
            kind="skill",
            id=skill.id,
            title=skill.next_step or f"Practice {skill.name}",
            reason=(
                f"{skill.name} is at {LEVEL_NAMES[skill.level]} and your target is "
                f"{LEVEL_NAMES[skill.target_level]}. {practiced}"
            ),
        )
    ]


def _study(db: Session, user: User) -> list[PriorityItem]:
    today = today_for(user)
    week = timedelta(days=7)
    start = today - week + timedelta(days=1)

    def studied(weeks_ago: int) -> int:
        shift = week * weeks_ago
        return sum(day.seconds for day in seconds_by_day(db, user, start - shift, today - shift))

    current, previous = studied(0), studied(1)
    if previous < ENOUGH_STUDY or current >= previous * STUDY_DROP:
        return []
    return [
        PriorityItem(
            kind="study",
            id=None,
            title="Plan your next study sessions",
            reason=(
                f"You studied {current / 3600:.1f} hours in the last 7 days, "
                f"and {previous / 3600:.1f} in the 7 before."
            ),
        )
    ]
