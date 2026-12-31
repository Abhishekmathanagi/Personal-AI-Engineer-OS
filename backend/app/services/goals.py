from datetime import date
from uuid import UUID

from sqlalchemy import ColumnElement, Select, and_, or_, select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.clock import today_for
from app.core.errors import NotFoundError
from app.models import Goal, User
from app.schemas.goal import GoalCreate, GoalUpdate, GoalView
from app.services.common import local_day


def completed_on(user: User) -> ColumnElement[date]:
    """The user's local date when a goal was finished."""
    return local_day(user, Goal.completed_at)


def goals_for_today(user: User) -> ColumnElement[bool]:
    """Everything still open that is due by today, plus whatever was finished today."""
    today = today_for(user)
    return or_(
        and_(Goal.completed_at.is_(None), Goal.due_date <= today), completed_on(user) == today
    )


def _filter_by_view(query: Select[Goal], user: User, view: GoalView) -> Select[Goal]:
    today = today_for(user)
    is_open = Goal.completed_at.is_(None)
    match view:
        case "today":
            return query.where(goals_for_today(user)).order_by(
                Goal.completed_at.is_not(None), Goal.priority.desc(), Goal.due_date, Goal.created_at
            )
        case "upcoming":
            return query.where(is_open, Goal.due_date > today).order_by(
                Goal.due_date, Goal.priority.desc(), Goal.created_at
            )
        case "overdue":
            return query.where(is_open, Goal.due_date < today).order_by(
                Goal.due_date, Goal.priority.desc(), Goal.created_at
            )
        case "completed":
            return query.where(Goal.completed_at.is_not(None)).order_by(Goal.completed_at.desc())


def list_goals(
    db: Session,
    user: User,
    *,
    view: GoalView | None,
    start: date | None,
    end: date | None,
    limit: int,
    offset: int,
) -> list[Goal]:
    query = select(Goal).where(Goal.user_id == user.id)
    if start:
        query = query.where(Goal.due_date >= start)
    if end:
        query = query.where(Goal.due_date <= end)
    if view:
        query = _filter_by_view(query, user, view)
    query = query.order_by(Goal.due_date, Goal.priority.desc(), Goal.id)
    return list(db.scalars(query.limit(limit).offset(offset)))


def goals_due_by(db: Session, user_id: UUID, day: date, *, limit: int) -> list[Goal]:
    """Goals still open that are due on that day or earlier, most important first."""
    return list(
        db.scalars(
            select(Goal)
            .where(Goal.user_id == user_id, Goal.completed_at.is_(None), Goal.due_date <= day)
            .order_by(Goal.priority.desc(), Goal.due_date, Goal.created_at)
            .limit(limit)
        )
    )


def get_goal(db: Session, user_id: UUID, goal_id: UUID) -> Goal:
    goal = db.scalar(select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id))
    if goal is None:
        raise NotFoundError("That goal doesn't exist.")
    return goal


def create_goal(db: Session, user_id: UUID, data: GoalCreate) -> Goal:
    goal = Goal(user_id=user_id, **data.model_dump())
    db.add(goal)
    db.commit()
    return goal


def update_goal(db: Session, user_id: UUID, goal_id: UUID, data: GoalUpdate) -> Goal:
    goal = get_goal(db, user_id, goal_id)
    changes = data.model_dump(exclude_unset=True)
    completed = changes.pop("completed", None)
    if completed is not None and completed != (goal.completed_at is not None):
        goal.completed_at = clock.now() if completed else None
    for field, value in changes.items():
        setattr(goal, field, value)
    db.commit()
    return goal


def delete_goal(db: Session, user_id: UUID, goal_id: UUID) -> None:
    db.delete(get_goal(db, user_id, goal_id))
    db.commit()
