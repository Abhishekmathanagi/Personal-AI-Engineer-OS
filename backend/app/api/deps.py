from typing import Annotated

from fastapi import Depends, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.errors import NotAuthenticatedError
from app.core.security import get_token_verifier
from app.database.session import get_db
from app.models import User
from app.services.users import get_or_create_user

bearer = HTTPBearer(auto_error=False)

DbSession = Annotated[Session, Depends(get_db)]
Limit = Annotated[int, Query(ge=1, le=200)]
Offset = Annotated[int, Query(ge=0)]


def get_current_user(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    """The user comes only from the verified token, never from the URL or request body."""
    if credentials is None:
        raise NotAuthenticatedError("Sign in to continue.")
    token_user = get_token_verifier().verify(credentials.credentials)
    return get_or_create_user(db, token_user)


CurrentUser = Annotated[User, Depends(get_current_user)]
