from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers


def add_goal(client: TestClient, headers: Headers, title: str, due: str, **extra: Any) -> str:
    body = {"title": title, "category": "learning", "due_date": due, **extra}
    response = client.post("/api/goals", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def titles(client: TestClient, headers: Headers, **params: str) -> list[str]:
    return [g["title"] for g in client.get("/api/goals", headers=headers, params=params).json()]


def test_views_use_the_users_own_date(client: TestClient, me: Headers, clock: Clock) -> None:
    # It is 11 March for this user, although it is still 10 March in UTC.
    add_goal(client, me, "late", "2026-03-10")
    add_goal(client, me, "now, low", "2026-03-11", priority=1)
    add_goal(client, me, "now, high", "2026-03-11", priority=3)
    add_goal(client, me, "soon", "2026-03-12")
    done = add_goal(client, me, "done", "2026-03-20")
    client.patch(f"/api/goals/{done}", headers=me, json={"completed": True})

    assert titles(client, me, view="today") == ["now, high", "late", "now, low", "done"]
    assert titles(client, me, view="overdue") == ["late"]
    assert titles(client, me, view="upcoming") == ["soon"]
    assert titles(client, me, view="completed") == ["done"]
    assert titles(client, me, start="2026-03-11", end="2026-03-12") == [
        "now, high",
        "now, low",
        "soon",
    ]
    clock.move(days=1)
    assert "done" not in titles(client, me, view="today")


def test_completing_twice_keeps_the_first_time_and_can_be_undone(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    url = f"/api/goals/{add_goal(client, me, 'x', '2026-03-11')}"
    first = client.patch(url, headers=me, json={"completed": True}).json()["completed_at"]
    clock.move(hours=1)
    assert client.patch(url, headers=me, json={"completed": True}).json()["completed_at"] == first
    assert client.patch(url, headers=me, json={"completed": False}).json()["completed_at"] is None


def test_update_changes_only_the_fields_sent(client: TestClient, me: Headers) -> None:
    goal_id = add_goal(client, me, "x", "2026-03-11", estimated_minutes=30, description="why")
    changed = client.patch(f"/api/goals/{goal_id}", headers=me, json={"title": "y"}).json()
    assert (changed["title"], changed["estimated_minutes"]) == ("y", 30)
    assert (changed["description"], changed["due_date"]) == ("why", "2026-03-11")
    cleared = client.patch(f"/api/goals/{goal_id}", headers=me, json={"estimated_minutes": None})
    assert cleared.json()["estimated_minutes"] is None


@pytest.mark.parametrize(
    "bad",
    [
        {"title": "  "},
        {"priority": 4},
        {"category": "sleep"},
        {"estimated_minutes": 0},
        {"due_date": None},
        {"completed_at": "2026-01-01T00:00:00Z"},
    ],
)
def test_bad_goals_are_rejected(client: TestClient, me: Headers, bad: dict[str, Any]) -> None:
    body = {"title": "x", "category": "learning", "due_date": "2026-03-11", **bad}
    assert client.post("/api/goals", headers=me, json=body).status_code == 422
    goal_id = add_goal(client, me, "x", "2026-03-11")
    assert client.patch(f"/api/goals/{goal_id}", headers=me, json=bad).status_code == 422


def test_goals_are_private(client: TestClient, me: Headers, sign_in: Any) -> None:
    url = f"/api/goals/{add_goal(client, me, 'secret', '2026-03-11')}"
    stranger = sign_in()
    assert titles(client, stranger) == []
    assert client.patch(url, headers=stranger, json={"title": "x"}).status_code == 404
    assert client.delete(url, headers=stranger).status_code == 404
    assert client.delete(url, headers=me).status_code == 204


def test_saving_a_review_again_replaces_it(client: TestClient, me: Headers, clock: Clock) -> None:
    url = "/api/reviews/2026-03-11"
    client.put(url, headers=me, json={"learned": "Joins", "blocker": "Sleep"})
    client.put(url, headers=me, json={"learned": "Indexes"})
    reviews = client.get("/api/reviews", headers=me).json()
    assert len(reviews) == 1
    assert (reviews[0]["learned"], reviews[0]["blocker"]) == ("Indexes", "")


def test_reviews_need_an_answer_and_a_day_that_has_happened(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    tomorrow = client.put("/api/reviews/2026-03-12", headers=me, json={"learned": "x"})
    assert tomorrow.status_code == 400
    empty = client.put("/api/reviews/2026-03-11", headers=me, json={"learned": "  "})
    assert empty.json() == {"detail": "Answer at least one question."}


def test_reviews_are_private(client: TestClient, me: Headers, sign_in: Any, clock: Clock) -> None:
    client.put("/api/reviews/2026-03-10", headers=me, json={"learned": "mine"})
    stranger = sign_in()
    client.put("/api/reviews/2026-03-10", headers=stranger, json={"learned": "theirs"})
    assert [r["learned"] for r in client.get("/api/reviews", headers=me).json()] == ["mine"]
