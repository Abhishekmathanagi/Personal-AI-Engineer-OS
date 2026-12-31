from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers


def add_problem(
    client: TestClient, headers: Headers, title: str = "Two Sum", **extra: Any
) -> dict[str, Any]:
    body = {
        "title": title,
        "topic": "Arrays",
        "difficulty": "easy",
        "solved": True,
        "practiced_on": "2026-03-11",
        **extra,
    }
    response = client.post("/api/problems", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()


def test_filters_and_totals(client: TestClient, me: Headers, clock: Clock) -> None:
    add_problem(client, me, "Two Sum")
    add_problem(client, me, "Word Ladder", topic="Graphs", difficulty="hard", solved=False)
    add_problem(client, me, "Islands", topic="graphs", difficulty="medium", attempts=3)

    def find(**params: Any) -> tuple[int, int]:
        page = client.get("/api/problems", headers=me, params=params).json()
        return page["total"], page["solved"]

    assert find() == (3, 2)
    assert find(search="graph") == (2, 1)
    assert find(difficulty="hard") == (1, 0)
    assert find(solved=True) == (2, 2)
    # "graphs" and "Graphs" are one topic.
    topics = client.get("/api/problems", headers=me).json()["topics"]
    assert topics == ["Arrays", "Graphs"]


def test_a_problem_can_be_changed_and_deleted(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    url = f"/api/problems/{add_problem(client, me, solved=False)['id']}"
    changed = client.patch(url, headers=me, json={"solved": True, "attempts": 4}).json()
    assert (changed["solved"], changed["attempts"], changed["title"]) == (True, 4, "Two Sum")
    assert client.patch(url, headers=me, json={"topic": "ARRAYS"}).json()["topic"] == "ARRAYS"
    assert client.delete(url, headers=me).status_code == 204
    assert client.patch(url, headers=me, json={"solved": True}).status_code == 404


@pytest.mark.parametrize(
    ("change", "status"),
    [
        ({"practiced_on": "2026-03-12"}, 400),
        ({"attempts": 0}, 422),
        ({"difficulty": "impossible"}, 422),
        ({"topic": "  "}, 422),
        ({"url": "javascript:alert(1)"}, 422),
    ],
)
def test_bad_problems_are_refused(
    client: TestClient, me: Headers, clock: Clock, change: dict[str, Any], status: int
) -> None:
    url = f"/api/problems/{add_problem(client, me)['id']}"
    assert client.patch(url, headers=me, json=change).status_code == status


def test_problems_are_private(client: TestClient, me: Headers, sign_in: Any, clock: Clock) -> None:
    url = f"/api/problems/{add_problem(client, me)['id']}"
    stranger = sign_in()
    assert client.get("/api/problems", headers=stranger).json()["total"] == 0
    assert client.patch(url, headers=stranger, json={"solved": False}).status_code == 404
    assert client.delete(url, headers=stranger).status_code == 404
