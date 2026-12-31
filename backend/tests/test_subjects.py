from collections.abc import Callable
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Headers

SignIn = Callable[..., Headers]


def subject_names(client: TestClient, headers: Headers) -> list[str]:
    return [subject["name"] for subject in client.get("/api/subjects", headers=headers).json()]


def test_create_rename_and_delete_a_subject(client: TestClient, sign_in: SignIn) -> None:
    me = sign_in()
    created = client.post("/api/subjects", headers=me, json={"name": "  System Design "})
    assert created.status_code == 201
    assert created.json()["name"] == "System Design"
    assert subject_names(client, me)[-1] == "System Design"

    url = f"/api/subjects/{created.json()['id']}"
    assert client.patch(url, headers=me, json={"name": "Design"}).json()["name"] == "Design"
    assert client.delete(url, headers=me).status_code == 204
    assert "Design" not in subject_names(client, me)


def test_create_rename_and_delete_a_topic(client: TestClient, sign_in: SignIn) -> None:
    me = sign_in()
    dsa = client.get("/api/subjects", headers=me).json()[1]
    created = client.post(f"/api/subjects/{dsa['id']}/topics", headers=me, json={"name": "Heaps"})
    assert created.status_code == 201
    url = f"/api/topics/{created.json()['id']}"
    assert client.patch(url, headers=me, json={"name": "Tries"}).json()["name"] == "Tries"
    topics = client.get("/api/subjects", headers=me).json()[1]["topics"]
    assert [topics[0]["name"], topics[-1]["name"]] == ["Arrays", "Tries"]
    assert client.delete(url, headers=me).status_code == 204
    assert client.delete(url, headers=me).status_code == 404


def test_duplicates_are_refused_whatever_the_case(client: TestClient, sign_in: SignIn) -> None:
    me = sign_in()
    dsa = client.get("/api/subjects", headers=me).json()[1]
    response = client.post("/api/subjects", headers=me, json={"name": "dsa"})
    assert response.status_code == 409
    assert response.json() == {"detail": 'You already have a subject called "dsa".'}
    topics_url = f"/api/subjects/{dsa['id']}/topics"
    assert client.post(topics_url, headers=me, json={"name": "ARRAYS"}).status_code == 409
    # A refused save must not break the next request.
    assert len(subject_names(client, me)) == 3


@pytest.mark.parametrize("body", [{}, {"name": "   "}, {"name": "x" * 81}])
def test_bad_names_are_rejected(client: TestClient, sign_in: SignIn, body: dict[str, str]) -> None:
    assert client.post("/api/subjects", headers=sign_in(), json=body).status_code == 422


def test_user_id_cannot_be_chosen_in_the_request(client: TestClient, sign_in: SignIn) -> None:
    body = {"name": "Sneaky", "user_id": str(uuid4())}
    assert client.post("/api/subjects", headers=sign_in(), json=body).status_code == 422


def test_one_user_cannot_see_or_change_anothers_data(client: TestClient, sign_in: SignIn) -> None:
    owner, stranger = sign_in(), sign_in()
    subject = client.post("/api/subjects", headers=owner, json={"name": "Private"}).json()
    subject_url = f"/api/subjects/{subject['id']}"
    topic = client.post(f"{subject_url}/topics", headers=owner, json={"name": "Secret"}).json()
    topic_url = f"/api/topics/{topic['id']}"

    assert "Private" not in subject_names(client, stranger)
    attempts = [
        client.patch(subject_url, headers=stranger, json={"name": "Hacked"}),
        client.delete(subject_url, headers=stranger),
        client.post(f"{subject_url}/topics", headers=stranger, json={"name": "Hacked"}),
        client.patch(topic_url, headers=stranger, json={"name": "Hacked"}),
        client.delete(topic_url, headers=stranger),
    ]
    assert [attempt.status_code for attempt in attempts] == [404] * 5

    unchanged = client.get("/api/subjects", headers=owner).json()[-1]
    assert unchanged["name"] == "Private"
    assert [item["name"] for item in unchanged["topics"]] == ["Secret"]
