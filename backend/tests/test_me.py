from collections.abc import Callable
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Subject, User
from tests.conftest import Headers, make_token


def test_first_visit_creates_one_profile_with_default_subjects(
    client: TestClient, db: Session
) -> None:
    user_id = uuid4()
    headers = {"Authorization": f"Bearer {make_token(user_id)}"}
    for _ in range(2):
        assert client.get("/api/me", headers=headers).json() == {
            "id": str(user_id),
            "email": "person@example.com",
            "display_name": "",
            "timezone": None,
            "daily_study_minutes": None,
            "muted_notifications": [],
        }
    assert db.scalar(select(func.count()).select_from(User).where(User.id == user_id)) == 1
    names = db.scalars(
        select(Subject.name).where(Subject.user_id == user_id).order_by(Subject.position)
    )
    assert list(names) == ["AI Engineering", "DSA", "Development"]


def test_update_changes_only_the_fields_sent(
    client: TestClient, sign_in: Callable[..., Headers]
) -> None:
    headers = sign_in()
    client.patch("/api/me", headers=headers, json={"timezone": "Asia/Kolkata"})
    response = client.patch("/api/me", headers=headers, json={"display_name": "  Asha  "})
    assert response.json()["display_name"] == "Asha"
    assert client.get("/api/me", headers=headers).json()["timezone"] == "Asia/Kolkata"


@pytest.mark.parametrize(
    "body",
    [
        {"timezone": "Mars/Base"},
        {"timezone": None},
        {"display_name": "x" * 81},
        {"id": str(uuid4())},
        {"email": "someone@else.com"},
        {"daily_study_minutes": 0},
        {"muted_notifications": ["everything"]},
    ],
)
def test_bad_updates_are_rejected(
    client: TestClient, sign_in: Callable[..., Headers], body: dict[str, object]
) -> None:
    assert client.patch("/api/me", headers=sign_in(), json=body).status_code == 422


def test_email_follows_supabase(client: TestClient) -> None:
    user_id = uuid4()
    for email in ("old@example.com", "new@example.com"):
        headers = {"Authorization": f"Bearer {make_token(user_id, email=email)}"}
        assert client.get("/api/me", headers=headers).json()["email"] == email
