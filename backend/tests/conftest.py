"""Tests use a real PostgreSQL test database and real signed tokens, but no internet."""

import json
import os
import time
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://career_os:career_os_dev@localhost:5433/career_os_test",
)
SUPABASE_URL = "https://project.supabase.test"
# Set before importing the app, so tests can never touch the real database.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["SUPABASE_URL"] = SUPABASE_URL
os.environ["CORS_ORIGINS"] = "http://localhost:3000"
# Nothing listens here, so no test can reach OpenAI or cost money.
os.environ["OPENAI_API_KEY"] = "not-a-real-key"
os.environ["OPENAI_BASE_URL"] = "http://127.0.0.1:9/v1"

import jwt
import pytest
from alembic.config import Config
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy import Connection
from sqlalchemy.orm import Session

from alembic import command
from app.database.session import get_db, get_engine
from app.main import app
from tests.fake_model import FakeModel

KEY_ID = "test-key"
SIGNING_KEY = ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config(str(Path(__file__).parents[1] / "alembic.ini"))


@pytest.fixture(scope="session", autouse=True)
def database(alembic_config: Config) -> None:
    name = get_engine().url.database or ""
    if not name.endswith("_test"):
        raise RuntimeError(f'Refusing to run: "{name}" is not a test database.')
    # Going down and up again proves the migrations work in both directions.
    command.upgrade(alembic_config, "head")
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")


@pytest.fixture
def connection() -> Iterator[Connection]:
    """Everything a test writes is rolled back, even after the app commits."""
    with get_engine().connect() as connection:
        transaction = connection.begin()
        yield connection
        transaction.rollback()


def open_session(connection: Connection) -> Session:
    return Session(connection, join_transaction_mode="create_savepoint", expire_on_commit=False)


@pytest.fixture
def db(connection: Connection) -> Iterator[Session]:
    with open_session(connection) as session:
        yield session


@pytest.fixture(autouse=True)
def supabase_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    public_key = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(SIGNING_KEY.public_key()))
    key_set = {"keys": [{**public_key, "kid": KEY_ID, "alg": "ES256", "use": "sig"}]}
    monkeypatch.setattr(jwt.PyJWKClient, "fetch_data", lambda _self: key_set)


@pytest.fixture
def client(connection: Connection) -> Iterator[TestClient]:
    def get_test_db() -> Iterator[Session]:
        # A new session for each request, like the real app.
        with open_session(connection) as session:
            yield session

    app.dependency_overrides[get_db] = get_test_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_token(
    user_id: UUID | str,
    *,
    key: Any = SIGNING_KEY,
    algorithm: str = "ES256",
    leave_out: str | None = None,
    **changes: Any,
) -> str:
    claims = {
        "sub": str(user_id),
        "email": "person@example.com",
        "aud": "authenticated",
        "iss": f"{SUPABASE_URL}/auth/v1",
        "exp": int(time.time()) + 3600,
        **changes,
    }
    if leave_out:
        del claims[leave_out]
    return jwt.encode(claims, key, algorithm=algorithm, headers={"kid": KEY_ID})


type Headers = dict[str, str]


class Clock:
    """A clock that only moves when a test moves it."""

    def __init__(self, at: datetime) -> None:
        self.at = at

    def move(self, **amount: int) -> None:
        self.at += timedelta(**amount)


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    # 20:00 UTC on Tuesday is already 01:30 on Wednesday 11 March in India.
    fake = Clock(datetime(2026, 3, 10, 20, 0, tzinfo=UTC))
    monkeypatch.setattr("app.core.clock.now", lambda: fake.at)
    return fake


@pytest.fixture
def me(client: TestClient, sign_in: Callable[..., Headers]) -> Headers:
    """A signed-in user in India."""
    headers = sign_in()
    client.patch("/api/me", headers=headers, json={"timezone": "Asia/Kolkata"})
    return headers


@pytest.fixture
def sign_in() -> Callable[..., Headers]:
    """Each call is a different person."""

    def _sign_in(**changes: Any) -> Headers:
        return {"Authorization": f"Bearer {make_token(uuid4(), **changes)}"}

    return _sign_in


@pytest.fixture
def model(monkeypatch: pytest.MonkeyPatch) -> FakeModel:
    fake = FakeModel()
    monkeypatch.setattr("app.services.assistant.create_model", lambda: fake)
    return fake
