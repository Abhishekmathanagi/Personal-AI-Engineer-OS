from datetime import date
from uuid import UUID

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.models import Goal
from app.schemas.goal import GoalCreate, GoalRead, GoalUpdate, GoalView
from app.services import goals as service

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("", response_model=list[GoalRead])
def list_goals(
    user: CurrentUser,
    db: DbSession,
    view: GoalView | None = None,
    start: date | None = None,
    end: date | None = None,
    limit: Limit = 100,
    offset: Offset = 0,
) -> list[Goal]:
    return service.list_goals(db, user, view=view, start=start, end=end, limit=limit, offset=offset)


@router.post("", response_model=GoalRead, status_code=status.HTTP_201_CREATED)
def create_goal(body: GoalCreate, user: CurrentUser, db: DbSession) -> Goal:
    return service.create_goal(db, user.id, body)


@router.get("/{goal_id}", response_model=GoalRead)
def read_goal(goal_id: UUID, user: CurrentUser, db: DbSession) -> Goal:
    return service.get_goal(db, user.id, goal_id)


@router.patch("/{goal_id}", response_model=GoalRead)
def update_goal(goal_id: UUID, body: GoalUpdate, user: CurrentUser, db: DbSession) -> Goal:
    return service.update_goal(db, user.id, goal_id, body)


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_goal(db, user.id, goal_id)
