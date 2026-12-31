from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core import clock
from app.core.errors import AppError, ConflictError, NotFoundError
from app.models import Skill, SkillEvidence, SkillLevelChange, User
from app.models.skill import EVIDENCE_LEVELS
from app.schemas.skill import EvidenceCreate, SkillCreate, SkillUpdate
from app.services.common import commit_unique, refuse_future
from app.services.projects import get_project

LEVEL_NAMES = {1: "Beginner", 2: "Learning", 3: "Intermediate", 4: "Proficient", 5: "Advanced"}


def list_skills(db: Session, user_id: UUID) -> list[Skill]:
    query = (
        select(Skill)
        .where(Skill.user_id == user_id)
        .order_by(Skill.level.desc(), Skill.name)
        .options(selectinload(Skill.evidence), selectinload(Skill.level_changes))
    )
    return list(db.scalars(query))


def get_skill(db: Session, user_id: UUID, skill_id: UUID, *, lock: bool = False) -> Skill:
    """Lock it when the level or evidence changes, so the two can't get out of step."""
    query = select(Skill).where(Skill.id == skill_id, Skill.user_id == user_id)
    skill = db.scalar(query.with_for_update() if lock else query)
    if skill is None:
        raise NotFoundError("That skill doesn't exist.")
    return skill


def create_skill(db: Session, user_id: UUID, data: SkillCreate) -> Skill:
    skill = Skill(user_id=user_id, **data.model_dump())
    db.add(skill)
    commit_unique(db, f'You already have a skill called "{data.name}".')
    return skill


def update_skill(db: Session, user: User, skill_id: UUID, data: SkillUpdate) -> Skill:
    skill = get_skill(db, user.id, skill_id, lock=True)
    changes = data.model_dump(exclude_unset=True)
    refuse_future(user, changes.get("last_practiced_on"))
    level = changes.pop("level", skill.level)
    if level != skill.level:
        _change_level(skill, level)
    for field, value in changes.items():
        setattr(skill, field, value)
    commit_unique(db, f'You already have a skill called "{skill.name}".')
    return skill


def _change_level(skill: Skill, level: int) -> None:
    if level > skill.level and level > skill.supported_level:
        raise AppError(f"{LEVEL_NAMES[level]} needs stronger evidence. Add practical work first.")
    skill.level_changes.insert(
        0, SkillLevelChange(from_level=skill.level, to_level=level, changed_at=clock.now())
    )
    skill.level = level


def delete_skill(db: Session, user_id: UUID, skill_id: UUID) -> None:
    db.delete(get_skill(db, user_id, skill_id))
    db.commit()


def add_evidence(db: Session, user: User, skill_id: UUID, data: EvidenceCreate) -> Skill:
    skill = get_skill(db, user.id, skill_id, lock=True)
    refuse_future(user, data.happened_on)
    if data.project_id:
        get_project(db, user.id, data.project_id)  # it must belong to the same person
    skill.evidence.append(SkillEvidence(**data.model_dump()))
    skill.last_practiced_on = max(skill.last_practiced_on or data.happened_on, data.happened_on)
    db.commit()
    db.refresh(skill)  # puts the new evidence in date order
    return skill


def delete_evidence(db: Session, user_id: UUID, skill_id: UUID, evidence_id: UUID) -> Skill:
    skill = get_skill(db, user_id, skill_id, lock=True)
    evidence = next((item for item in skill.evidence if item.id == evidence_id), None)
    if evidence is None:
        raise NotFoundError("That evidence doesn't exist.")
    others = [EVIDENCE_LEVELS[item.kind] for item in skill.evidence if item is not evidence]
    if skill.level > max(others, default=1):
        raise ConflictError(
            f"Your {LEVEL_NAMES[skill.level]} level needs this evidence. Lower the level first."
        )
    skill.evidence.remove(evidence)
    db.commit()
    return skill
