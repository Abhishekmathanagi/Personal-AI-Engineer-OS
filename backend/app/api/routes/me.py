from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.models import User
from app.schemas.user import UserRead, UserUpdate
from app.services.users import update_user

router = APIRouter(prefix="/me", tags=["profile"])


@router.get("", response_model=UserRead)
def read_me(user: CurrentUser) -> User:
    return user


@router.patch("", response_model=UserRead)
def update_me(changes: UserUpdate, user: CurrentUser, db: DbSession) -> User:
    return update_user(db, user, changes)
