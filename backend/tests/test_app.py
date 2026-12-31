from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, delete, func, select
from sqlalchemy.orm import Session

from alembic import command
from app.core.config import Settings
from app.core.security import TokenUser
from app.database.session import get_db, get_engine
from app.main import app
from app.models import Subject, User
from app.services.users import get_or_create_user


def test_health(client: TestClient) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}


def test_database_down_gives_a_clear_error(client: TestClient) -> None:
    def broken_db() -> Iterator[Session]:
        with Session(create_engine("postgresql+psycopg://x:x@localhost:1/x")) as session:
            yield session

    app.dependency_overrides[get_db] = broken_db
    response = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert response.status_code == 503
    assert "database" in response.json()["detail"]
    # Without this header the browser would hide the message from the frontend.
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"


@pytest.mark.parametrize(
    ("origin", "allowed"), [("http://localhost:3000", True), ("https://evil.example", False)]
)
def test_only_our_frontend_may_call_the_api(client: TestClient, origin: str, allowed: bool) -> None:
    response = client.options(
        "/api/me", headers={"Origin": origin, "Access-Control-Request-Method": "PATCH"}
    )
    assert ("access-control-allow-origin" in response.headers) is allowed


def test_models_match_the_migrations(alembic_config: Config) -> None:
    command.check(alembic_config)


def test_two_first_visits_at_once_create_one_profile() -> None:
    token_user = TokenUser(id=uuid4(), email="race@example.com")

    def visit() -> None:
        with Session(get_engine()) as session:
            get_or_create_user(session, token_user)

    try:
        with ThreadPoolExecutor(max_workers=5) as pool:
            for future in [pool.submit(visit) for _ in range(5)]:
                future.result()
        with Session(get_engine()) as session:
            count = select(func.count()).where(Subject.user_id == token_user.id)
            assert session.scalar(count) == 3
    finally:
        with Session(get_engine()) as session:
            session.execute(delete(User).where(User.id == token_user.id))
            session.commit()


@pytest.mark.parametrize("prefix", ["postgres://", "postgresql://", "postgresql+psycopg://"])
def test_hosted_database_addresses_get_the_right_driver(prefix: str) -> None:
    assert Settings(database_url=f"{prefix}host/db").database_url == "postgresql+psycopg://host/db"


def test_a_slash_after_the_frontend_address_does_no_harm() -> None:
    settings = Settings(cors_origins="https://my-app.vercel.app/, http://localhost:3000")
    assert settings.cors_origin_list == ["https://my-app.vercel.app", "http://localhost:3000"]
