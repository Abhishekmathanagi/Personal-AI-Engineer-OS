from typing import Any

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import User
from app.schemas.user import UserRead, UserUpdate
from app.services.account import delete_all_data, export_data
from app.services.users import update_user

router = APIRouter(prefix="/me", tags=["profile"])


@router.get("", response_model=UserRead)
def read_me(user: CurrentUser) -> User:
    return user


@router.patch("", response_model=UserRead)
def update_me(changes: UserUpdate, user: CurrentUser, db: DbSession) -> User:
    return update_user(db, user, changes)


@router.get("/export")
def export_me(user: CurrentUser, db: DbSession) -> dict[str, Any]:
    return export_data(db, user)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(user: CurrentUser, db: DbSession) -> None:
    delete_all_data(db, user)
