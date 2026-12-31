from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession, Limit, Offset
from app.models import DsaProblem
from app.schemas.problem import (
    Difficulty,
    ProblemCreate,
    ProblemPage,
    ProblemRead,
    ProblemUpdate,
)
from app.services import problems as service

router = APIRouter(prefix="/problems", tags=["problems"])


@router.get("")
def list_problems(
    user: CurrentUser,
    db: DbSession,
    search: Annotated[str, Query(max_length=100)] = "",
    difficulty: Difficulty | None = None,
    solved: bool | None = None,
    limit: Limit = 20,
    offset: Offset = 0,
) -> ProblemPage:
    return service.list_problems(
        db,
        user.id,
        search=search.strip(),
        difficulty=difficulty,
        solved=solved,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ProblemRead, status_code=status.HTTP_201_CREATED)
def create_problem(body: ProblemCreate, user: CurrentUser, db: DbSession) -> DsaProblem:
    return service.create_problem(db, user, body)


@router.patch("/{problem_id}", response_model=ProblemRead)
def update_problem(
    problem_id: UUID, body: ProblemUpdate, user: CurrentUser, db: DbSession
) -> DsaProblem:
    return service.update_problem(db, user, problem_id, body)


@router.delete("/{problem_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_problem(problem_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_problem(db, user.id, problem_id)
