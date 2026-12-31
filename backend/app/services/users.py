from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.security import TokenUser
from app.models import Subject, Topic, User
from app.schemas.user import UserUpdate
from app.services.default_subjects import DEFAULT_SUBJECTS


def get_or_create_user(db: Session, token_user: TokenUser) -> User:
    """Finds the profile for a signed-in person, creating it on their first visit."""
    user = db.get(User, token_user.id)
    if user is None:
        # Two first requests can arrive together. Only one insert wins and adds the defaults.
        created = db.scalar(
            insert(User)
            .values(id=token_user.id, email=token_user.email)
            .on_conflict_do_nothing()
            .returning(User.id)
        )
        if created is not None:
            _add_default_subjects(db, token_user)
        db.commit()
        user = db.get_one(User, token_user.id)
    if user.email != token_user.email:
        user.email = token_user.email  # changed in Supabase
        db.commit()
    return user


def _add_default_subjects(db: Session, token_user: TokenUser) -> None:
    for subject_position, (name, topics) in enumerate(DEFAULT_SUBJECTS.items()):
        db.add(
            Subject(
                user_id=token_user.id,
                name=name,
                position=subject_position,
                topics=[Topic(name=topic, position=i) for i, topic in enumerate(topics)],
            )
        )


def update_user(db: Session, user: User, changes: UserUpdate) -> User:
    for field, value in changes.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    return user
