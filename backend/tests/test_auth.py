import time
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.security import get_token_verifier
from app.main import app
from tests.conftest import make_token

PRIVATE_ROUTES = [
    (method.upper(), path)
    for path, methods in app.openapi()["paths"].items()
    for method in methods
    if path != "/api/health"
]


def get_me(client: TestClient, token: str):
    return client.get("/api/me", headers={"Authorization": f"Bearer {token}"})


@pytest.mark.parametrize(("method", "path"), PRIVATE_ROUTES)
def test_every_private_route_needs_a_login(client: TestClient, method: str, path: str) -> None:
    path = path.replace("{subject_id}", str(uuid4())).replace("{topic_id}", str(uuid4()))
    response = client.request(method, path, json={"name": "x"})
    assert response.status_code == 401


def test_a_valid_token_is_accepted(client: TestClient) -> None:
    user_id = uuid4()
    response = get_me(client, make_token(user_id))
    assert response.status_code == 200
    assert response.json()["id"] == str(user_id)


BAD_TOKENS = {
    "expired": lambda: make_token(uuid4(), exp=int(time.time()) - 60),
    "signed by someone else": lambda: make_token(
        uuid4(), key=ec.generate_private_key(ec.SECP256R1())
    ),
    "signed with a shared secret": lambda: make_token(
        uuid4(), key="a-shared-secret-that-is-long-enough", algorithm="HS256"
    ),
    "not signed": lambda: make_token(uuid4(), key=None, algorithm="none"),
    "wrong audience": lambda: make_token(uuid4(), aud="anon"),
    "another project": lambda: make_token(uuid4(), iss="https://other.supabase.co/auth/v1"),
    "no expiry": lambda: make_token(uuid4(), leave_out="exp"),
    "no user": lambda: make_token(uuid4(), leave_out="sub"),
    "user is not a UUID": lambda: make_token("admin"),
    "not a token": lambda: "hello",
}


@pytest.mark.parametrize("name", BAD_TOKENS)
def test_bad_tokens_are_rejected(client: TestClient, name: str) -> None:
    response = get_me(client, BAD_TOKENS[name]())
    assert response.status_code == 401
    assert response.json() == {"detail": "Your session has ended. Sign in again."}


def test_supabase_being_down_is_not_reported_as_a_bad_login(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(_self: jwt.PyJWKClient) -> None:
        raise jwt.PyJWKClientConnectionError("offline")

    get_token_verifier.cache_clear()
    monkeypatch.setattr(jwt.PyJWKClient, "fetch_data", fail)
    assert get_me(client, make_token(uuid4())).status_code == 503
    get_token_verifier.cache_clear()


def test_missing_supabase_url_is_explained(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    get_token_verifier.cache_clear()
    monkeypatch.setattr(get_settings(), "supabase_url", "")
    response = get_me(client, make_token(uuid4()))
    assert response.status_code == 503
    assert "Supabase URL" in response.json()["detail"]
    get_token_verifier.cache_clear()
