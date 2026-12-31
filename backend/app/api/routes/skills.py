from uuid import UUID

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import Skill
from app.schemas.skill import EvidenceCreate, SkillCreate, SkillRead, SkillUpdate
from app.services import skills as service

router = APIRouter(prefix="/skills", tags=["skills"])


@router.get("", response_model=list[SkillRead])
def list_skills(user: CurrentUser, db: DbSession) -> list[Skill]:
    return service.list_skills(db, user.id)


@router.post("", response_model=SkillRead, status_code=status.HTTP_201_CREATED)
def create_skill(body: SkillCreate, user: CurrentUser, db: DbSession) -> Skill:
    return service.create_skill(db, user.id, body)


@router.get("/{skill_id}", response_model=SkillRead)
def read_skill(skill_id: UUID, user: CurrentUser, db: DbSession) -> Skill:
    return service.get_skill(db, user.id, skill_id)


@router.patch("/{skill_id}", response_model=SkillRead)
def update_skill(skill_id: UUID, body: SkillUpdate, user: CurrentUser, db: DbSession) -> Skill:
    return service.update_skill(db, user, skill_id, body)


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill(skill_id: UUID, user: CurrentUser, db: DbSession) -> None:
    service.delete_skill(db, user.id, skill_id)


@router.post("/{skill_id}/evidence", response_model=SkillRead, status_code=status.HTTP_201_CREATED)
def add_evidence(skill_id: UUID, body: EvidenceCreate, user: CurrentUser, db: DbSession) -> Skill:
    return service.add_evidence(db, user, skill_id, body)


@router.delete("/{skill_id}/evidence/{evidence_id}", response_model=SkillRead)
def delete_evidence(skill_id: UUID, evidence_id: UUID, user: CurrentUser, db: DbSession) -> Skill:
    return service.delete_evidence(db, user.id, skill_id, evidence_id)
