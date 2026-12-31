"""The log of coding problems. Analytics count from it."""

from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import DsaProblem, User
from app.schemas.problem import (
    Difficulty,
    ProblemCreate,
    ProblemPage,
    ProblemRead,
    ProblemUpdate,
)
from app.services.common import refuse_future


def list_problems(
    db: Session,
    user_id: UUID,
    *,
    search: str,
    difficulty: Difficulty | None,
    solved: bool | None,
    limit: int,
    offset: int,
) -> ProblemPage:
    filters = [DsaProblem.user_id == user_id]
    if search:
        filters.append(
            or_(
                DsaProblem.title.icontains(search, autoescape=True),
                DsaProblem.topic.icontains(search, autoescape=True),
                DsaProblem.notes.icontains(search, autoescape=True),
            )
        )
    if difficulty:
        filters.append(DsaProblem.difficulty == difficulty)
    if solved is not None:
        filters.append(DsaProblem.solved.is_(solved))
    total, solved_count = db.execute(
        select(func.count(), func.count().filter(DsaProblem.solved)).where(*filters)
    ).one()
    items = db.scalars(
        select(DsaProblem)
        .where(*filters)
        .order_by(DsaProblem.practiced_on.desc(), DsaProblem.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    topics = db.scalars(
        select(DsaProblem.topic)
        .where(DsaProblem.user_id == user_id)
        .distinct()
        .order_by(DsaProblem.topic)
    )
    return ProblemPage(
        items=[ProblemRead.model_validate(item) for item in items],
        total=total,
        solved=solved_count,
        topics=list(topics),
    )


def get_problem(db: Session, user_id: UUID, problem_id: UUID) -> DsaProblem:
    problem = db.scalar(
        select(DsaProblem).where(DsaProblem.id == problem_id, DsaProblem.user_id == user_id)
    )
    if problem is None:
        raise NotFoundError("That problem doesn't exist.")
    return problem


def create_problem(db: Session, user: User, data: ProblemCreate) -> DsaProblem:
    refuse_future(user, data.practiced_on)
    problem = DsaProblem(user_id=user.id, **data.model_dump())
    problem.topic = _known_spelling(db, user.id, data.topic)
    db.add(problem)
    db.commit()
    return problem


def update_problem(db: Session, user: User, problem_id: UUID, data: ProblemUpdate) -> DsaProblem:
    problem = get_problem(db, user.id, problem_id)
    changes = data.model_dump(exclude_unset=True)
    refuse_future(user, changes.get("practiced_on"))
    # The same topic in other letters is a correction of the spelling, so it is kept as typed.
    if "topic" in changes and changes["topic"].lower() != problem.topic.lower():
        changes["topic"] = _known_spelling(db, user.id, changes["topic"])
    for field, value in changes.items():
        setattr(problem, field, value)
    db.commit()
    return problem


def delete_problem(db: Session, user_id: UUID, problem_id: UUID) -> None:
    db.delete(get_problem(db, user_id, problem_id))
    db.commit()


def _known_spelling(db: Session, user_id: UUID, topic: str) -> str:
    """ "graphs" becomes "Graphs" if that is already used, so one topic isn't counted as two."""
    used = db.scalar(
        select(DsaProblem.topic)
        .where(DsaProblem.user_id == user_id, func.lower(DsaProblem.topic) == topic.lower())
        .limit(1)
    )
    return used or topic
