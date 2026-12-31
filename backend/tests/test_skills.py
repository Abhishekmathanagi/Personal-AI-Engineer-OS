from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers


def add_skill(client: TestClient, headers: Headers, name: str = "Python", **extra: Any) -> str:
    body = {"name": name, "category": "programming", "target_level": 4, **extra}
    response = client.post("/api/skills", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def add_evidence(
    client: TestClient, headers: Headers, skill: str, kind: str, day: str = "2026-03-11"
) -> dict[str, Any]:
    body = {"kind": kind, "title": kind, "happened_on": day}
    response = client.post(f"/api/skills/{skill}/evidence", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()


def test_level_needs_evidence(client: TestClient, me: Headers, clock: Clock) -> None:
    url = f"/api/skills/{add_skill(client, me)}"
    skill = client.get(url, headers=me).json()
    assert (skill["level"], skill["supported_level"]) == (1, 1)

    refused = client.patch(url, headers=me, json={"level": 2})
    assert (refused.status_code, "evidence" in refused.json()["detail"]) == (400, True)

    # Evidence unlocks levels, but never raises the level by itself.
    skill = add_evidence(client, me, skill["id"], "project")
    assert (skill["level"], skill["supported_level"]) == (1, 4)
    skill = client.patch(url, headers=me, json={"level": 4}).json()
    assert skill["level"] == 4
    assert skill["level_changes"] == [
        {"from_level": 1, "to_level": 4, "changed_at": "2026-03-10T20:00:00Z"}
    ]
    assert client.patch(url, headers=me, json={"level": 5}).status_code == 400
    assert client.patch(url, headers=me, json={"level": 2}).json()["level"] == 2


@pytest.mark.parametrize(
    ("kind", "level"),
    [("exercise", 2), ("feature", 3), ("debugging", 4), ("project", 4), ("real_world", 5)],
)
def test_what_each_kind_of_evidence_proves(
    client: TestClient, me: Headers, clock: Clock, kind: str, level: int
) -> None:
    assert add_evidence(client, me, add_skill(client, me), kind)["supported_level"] == level


def test_evidence_behind_the_level_cannot_be_deleted(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    skill = add_skill(client, me)
    url = f"/api/skills/{skill}"
    evidence = add_evidence(client, me, skill, "feature")["evidence"][0]["id"]
    client.patch(url, headers=me, json={"level": 3})
    assert client.delete(f"{url}/evidence/{evidence}", headers=me).status_code == 409
    client.patch(url, headers=me, json={"level": 1})
    assert client.delete(f"{url}/evidence/{evidence}", headers=me).json()["evidence"] == []


def test_evidence_moves_the_last_practice_date_forward_only(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    skill = add_skill(client, me)
    assert add_evidence(client, me, skill, "exercise", "2026-03-05")["last_practiced_on"]
    newest = add_evidence(client, me, skill, "exercise", "2026-03-01")
    assert newest["last_practiced_on"] == "2026-03-05"
    assert [item["happened_on"] for item in newest["evidence"]] == ["2026-03-05", "2026-03-01"]


def test_bad_skill_input_is_refused(client: TestClient, me: Headers, clock: Clock) -> None:
    skill = add_skill(client, me)
    url = f"/api/skills/{skill}"
    good = {"kind": "exercise", "title": "x", "happened_on": "2026-03-11"}

    def add(**changes: Any) -> int:
        return client.post(f"{url}/evidence", headers=me, json=good | changes).status_code

    assert add(happened_on="2026-03-12") == 400  # tomorrow
    assert add(kind="watched_a_video") == 422
    assert add(url="javascript:alert(1)") == 422
    assert add(url="https://github.com/me/repo") == 201
    same_name = {"name": "PYTHON", "category": "programming"}
    assert client.post("/api/skills", headers=me, json=same_name).status_code == 409
    with_level = {"name": "Go", "category": "programming", "level": 5}
    assert client.post("/api/skills", headers=me, json=with_level).status_code == 422
    assert (
        client.patch(url, headers=me, json={"last_practiced_on": "2026-04-01"}).status_code == 400
    )
