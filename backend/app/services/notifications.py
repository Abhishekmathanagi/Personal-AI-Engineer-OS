"""Reminders, worked out from what is open right now. Only "was it read" is saved."""

from collections.abc import Callable
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.clock import today_for
from app.models import NotificationRead, Project, ProjectMilestone, ProjectTask, User
from app.schemas.notification import NotificationItem, NotificationKind
from app.services.applications import agenda
from app.services.common import relative_day
from app.services.dashboard import activity_by_day, calculate_streaks
from app.services.goals import goals_due_by
from app.services.projects import ACTIVE, projects_due_by

MAX_ITEMS = 30
SOON = timedelta(days=1)
PROJECT_SOON = timedelta(days=3)
INTERVIEW_SOON = timedelta(days=2)
STREAK_MILESTONES = (7, 30, 100, 365)


def list_notifications(db: Session, user: User) -> list[NotificationItem]:
    """Late things first, then the nearest date."""
    today = today_for(user)
    sources: dict[NotificationKind, Callable[[Session, User, date], list[NotificationItem]]] = {
        "goal": _goals,
        "project": _projects,
        "application": _applications,
        "streak": _streak,
    }
    items = [
        item
        for kind, source in sources.items()
        if kind not in user.muted_notifications
        for item in source(db, user, today)
    ]
    items = sorted(items, key=lambda item: (not item.late, item.day))[:MAX_ITEMS]
    read = set(
        db.scalars(
            select(NotificationRead.key).where(
                NotificationRead.user_id == user.id,
                NotificationRead.key.in_([item.key for item in items]),
            )
        )
    )
    for item in items:
        item.read = item.key in read
    return items


def mark_read(db: Session, user: User, keys: list[str]) -> list[NotificationItem]:
    """Ignores keys that aren't in the list right now, so nothing else can be stored."""
    known = {item.key for item in list_notifications(db, user)} & set(keys)
    if known:
        db.execute(
            insert(NotificationRead)
            .values([{"user_id": user.id, "key": key} for key in known])
            .on_conflict_do_nothing()
        )
        db.commit()
    return list_notifications(db, user)


def _item(
    kind: NotificationKind, name: str, day: date, today: date, **fields: object
) -> NotificationItem:
    late = day < today
    # A new date, or becoming late, is news again. So both are part of the key.
    key = f"{name}:{day}:{'late' if late else 'soon'}"
    return NotificationItem.model_validate(
        {"key": key, "kind": kind, "day": day, "late": late, "read": False, "at": None, **fields}
    )


def _due(day: date, today: date) -> str:
    return f"{'was due' if day < today else 'is due'} {relative_day(day, today)}"


def _goals(db: Session, user: User, today: date) -> list[NotificationItem]:
    return [
        _item(
            "goal",
            f"goal:{goal.id}",
            goal.due_date,
            today,
            id=goal.id,
            title=goal.title,
            detail=f"Goal {_due(goal.due_date, today)}",
        )
        for goal in goals_due_by(db, user.id, today + SOON, limit=MAX_ITEMS)
    ]


def _projects(db: Session, user: User, today: date) -> list[NotificationItem]:
    items = [
        _item(
            "project",
            f"project:{project.id}",
            project.deadline,
            today,
            id=project.id,
            title=project.name,
            detail=f"Project {_due(project.deadline, today)}",
        )
        for project in projects_due_by(db, user.id, today + PROJECT_SOON, limit=MAX_ITEMS)
        if project.deadline
    ]
    parts: list[tuple[str, type[ProjectTask] | type[ProjectMilestone], timedelta]] = [
        ("Task", ProjectTask, SOON),
        ("Milestone", ProjectMilestone, PROJECT_SOON),
    ]
    for label, model, ahead in parts:
        rows = db.execute(
            select(model.id, model.title, model.due_date, Project.id, Project.name)
            .join(Project, Project.id == model.project_id)
            .where(
                Project.user_id == user.id,
                Project.status.in_(ACTIVE),
                model.completed_at.is_(None),
                model.due_date <= today + ahead,
            )
            .order_by(model.due_date)
            .limit(MAX_ITEMS)
        )
        items += [
            _item(
                "project",
                f"{label.lower()}:{part_id}",
                due,
                today,
                id=project_id,
                title=title,
                detail=f"{label} in {project} {_due(due, today)}",
            )
            for part_id, title, due, project_id, project in rows
            if due
        ]
    return items


def _applications(db: Session, user: User, today: date) -> list[NotificationItem]:
    items = []
    for entry in agenda(db, user):
        if entry.kind == "interview" and entry.day <= today + INTERVIEW_SOON and entry.at:
            title = f"{entry.round_name} at {entry.company}"
            detail = f"Interview {relative_day(entry.day, today)}"
            name = f"interview:{entry.application_id}:{entry.at.timestamp():.0f}"
        elif entry.kind == "follow_up" and entry.day <= today:
            title = f"Follow up with {entry.company}"
            detail = f"Follow-up {_due(entry.day, today)}"
            name = f"follow_up:{entry.application_id}"
        else:
            continue
        items.append(
            _item(
                "application",
                name,
                entry.day,
                today,
                id=entry.application_id,
                title=title,
                detail=detail,
                at=entry.at,
            )
        )
    return items


def _streak(db: Session, user: User, today: date) -> list[NotificationItem]:
    """A gentle reminder while the streak can still go on, and a note when it gets long."""
    days = {item.date for item in activity_by_day(db, user, today)}
    current, _ = calculate_streaks(days, today)
    if today not in days and current >= 2:
        title, detail = f"{current}-day streak", "Study or finish a goal today to keep it going"
    elif today in days and current in STREAK_MILESTONES:
        title, detail = f"{current}-day streak reached", "You've been active every day"
    else:
        return []
    return [_item("streak", f"streak:{current}", today, today, id=None, title=title, detail=detail)]
