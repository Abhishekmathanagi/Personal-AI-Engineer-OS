from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import Clock, Headers


def subject(client: TestClient, headers: Headers, name: str = "DSA") -> dict[str, Any]:
    subjects = client.get("/api/subjects", headers=headers).json()
    return next(item for item in subjects if item["name"] == name)


def start(client: TestClient, headers: Headers) -> Any:
    dsa = subject(client, headers)
    body = {
        "subject_id": dsa["id"],
        "topic_id": dsa["topics"][0]["id"],
        "session_type": "coding",
    }
    return client.post("/api/study/timer", headers=headers, json=body)


def add_session(
    client: TestClient, headers: Headers, started_at: str, minutes: int, **extra: Any
) -> dict[str, Any]:
    body = {
        "subject_id": subject(client, headers)["id"],
        "session_type": "learning",
        "started_at": started_at,
        "duration_minutes": minutes,
        **extra,
    }
    response = client.post("/api/study/sessions", headers=headers, json=body)
    assert response.status_code == 201, response.text
    return response.json()


def test_timer_leaves_out_every_pause(client: TestClient, me: Headers, clock: Clock) -> None:
    assert client.get("/api/study/timer", headers=me).json() is None
    assert start(client, me).status_code == 201
    clock.move(minutes=10)
    for _ in range(2):  # a double click must not restart the pause
        assert client.post("/api/study/timer/pause", headers=me).json()["paused"] is True
        clock.move(minutes=5)
    assert client.get("/api/study/timer", headers=me).json()["elapsed_seconds"] == 600
    for _ in range(2):
        assert client.post("/api/study/timer/resume", headers=me).json()["paused"] is False
    clock.move(minutes=20)
    client.post("/api/study/timer/pause", headers=me)
    clock.move(hours=3)

    done = client.post(
        "/api/study/timer/finish", headers=me, json={"learned": "Two pointers", "understanding": 4}
    ).json()
    assert done["duration_seconds"] == 30 * 60
    assert (done["learned"], done["topic"]["name"]) == ("Two pointers", "Arrays")
    assert client.get("/api/study/timer", headers=me).json() is None


def test_only_one_timer_runs_at_a_time(client: TestClient, me: Headers) -> None:
    start(client, me)
    response = start(client, me)
    assert response.status_code == 409
    assert "already running" in response.json()["detail"]
    assert client.delete("/api/study/timer", headers=me).status_code == 204
    assert start(client, me).status_code == 201


def test_a_forgotten_timer_can_be_corrected(client: TestClient, me: Headers, clock: Clock) -> None:
    start(client, me)
    clock.move(hours=9)
    url = "/api/study/timer/finish"
    too_long = client.post(url, headers=me, json={"duration_minutes": 600})
    assert too_long.status_code == 400
    done = client.post(url, headers=me, json={"duration_minutes": 45})
    assert done.json()["duration_seconds"] == 45 * 60


def test_a_timer_left_on_for_days_is_capped(client: TestClient, me: Headers, clock: Clock) -> None:
    start(client, me)
    clock.move(days=3)
    done = client.post("/api/study/timer/finish", headers=me, json={})
    assert done.json()["duration_seconds"] == 24 * 60 * 60


@pytest.mark.parametrize("action", ["pause", "resume", "finish"])
def test_actions_without_a_timer_are_explained(
    client: TestClient, me: Headers, action: str
) -> None:
    response = client.post(f"/api/study/timer/{action}", headers=me, json={})
    assert (response.status_code, response.json()["detail"]) == (404, "No timer is running.")


def test_notes_can_be_saved_while_the_timer_runs(client: TestClient, me: Headers) -> None:
    timer = start(client, me).json()
    url = f"/api/study/sessions/{timer['id']}"
    assert client.patch(url, headers=me, json={"learned": "draft"}).status_code == 200
    assert client.get("/api/study/timer", headers=me).json()["learned"] == "draft"
    assert client.patch(url, headers=me, json={"duration_minutes": 5}).status_code == 400


def test_history_filters_and_totals(client: TestClient, me: Headers, clock: Clock) -> None:
    add_session(client, me, "2026-03-09T10:00:00+05:30", 60, learned="Binary search 100%")
    add_session(client, me, "2026-03-10T23:30:00+05:30", 30)
    ai = subject(client, me, "AI Engineering")
    add_session(client, me, "2026-03-11T00:30:00+05:30", 15, subject_id=ai["id"])
    start(client, me)  # a running timer is not history

    def find(**params: Any) -> tuple[int, int]:
        page = client.get("/api/study/sessions", headers=me, params=params).json()
        return page["total"], page["total_seconds"] // 60

    assert find() == (3, 105)
    assert find(limit=1) == (3, 105)  # totals cover every page
    # 00:30 in India is still the day before in UTC. It must count for the local day.
    assert find(start="2026-03-11", end="2026-03-11") == (1, 15)
    assert find(end="2026-03-10") == (2, 90)
    assert find(subject_id=ai["id"]) == (1, 15)
    assert find(search="BINARY") == (1, 60)
    assert find(search="dsa") == (2, 90)
    assert find(search="100%") == (1, 60)
    assert find(search="_") == (0, 0)  # wildcards are treated as plain text


def test_editing_a_session(client: TestClient, me: Headers, clock: Clock) -> None:
    dsa, ai = subject(client, me), subject(client, me, "AI Engineering")
    session = add_session(
        client, me, "2026-03-09T10:00:00Z", 60, topic_id=dsa["topics"][0]["id"], learned="keep"
    )
    url = f"/api/study/sessions/{session['id']}"
    longer = client.patch(url, headers=me, json={"duration_minutes": 90}).json()
    assert (longer["duration_seconds"], longer["ended_at"]) == (5400, "2026-03-09T11:30:00Z")
    moved = client.patch(url, headers=me, json={"subject_id": ai["id"]}).json()
    assert (moved["subject"]["name"], moved["topic"]) == ("AI Engineering", None)
    assert moved["learned"] == "keep"
    wrong = client.patch(url, headers=me, json={"topic_id": dsa["topics"][0]["id"]})
    assert wrong.json() == {"detail": "That topic belongs to a different subject."}


def test_sessions_cannot_end_in_the_future(client: TestClient, me: Headers, clock: Clock) -> None:
    body = {
        "subject_id": subject(client, me)["id"],
        "session_type": "learning",
        "started_at": "2026-03-10T19:30:00Z",
        "duration_minutes": 60,
    }
    assert client.post("/api/study/sessions", headers=me, json=body).status_code == 400


def test_summary_groups_by_local_day_and_topic(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    dsa = subject(client, me)
    add_session(client, me, "2026-03-11T00:10:00+05:30", 20, topic_id=dsa["topics"][1]["id"])
    add_session(client, me, "2026-03-11T00:40:00+05:30", 10)
    add_session(client, me, "2026-03-05T12:00:00+05:30", 60)
    add_session(client, me, "2026-03-04T12:00:00+05:30", 60)  # eight days ago
    summary = client.get("/api/study/summary?days=7", headers=me).json()
    assert (summary["start"], summary["end"]) == ("2026-03-05", "2026-03-11")
    assert [(d["date"], d["seconds"] // 60) for d in summary["days"]] == [
        ("2026-03-05", 60),
        ("2026-03-11", 30),
    ]
    assert (summary["total_seconds"] // 60, summary["active_days"]) == (90, 2)
    february = client.get("/api/study/summary?days=28&end=2026-02-28", headers=me).json()
    assert (february["start"], february["total_seconds"]) == ("2026-02-01", 0)
    assert summary["top_topics"] == [{"topic": "Strings", "subject": "DSA", "seconds": 1200}]


def test_used_subjects_and_topics_cannot_be_deleted(
    client: TestClient, me: Headers, clock: Clock
) -> None:
    dsa = subject(client, me)
    topic = dsa["topics"][0]
    session = add_session(client, me, "2026-03-09T10:00:00Z", 60, topic_id=topic["id"])
    urls = [f"/api/topics/{topic['id']}", f"/api/subjects/{dsa['id']}"]
    for url in urls:
        response = client.delete(url, headers=me)
        assert response.status_code == 409
        assert "has study sessions" in response.json()["detail"]
    client.delete(f"/api/study/sessions/{session['id']}", headers=me)
    assert [client.delete(url, headers=me).status_code for url in urls] == [204, 204]


def test_study_data_is_private(client: TestClient, me: Headers, sign_in: Any, clock: Clock) -> None:
    session = add_session(client, me, "2026-03-09T10:00:00Z", 60, learned="secret")
    start(client, me)
    stranger = sign_in()
    url = f"/api/study/sessions/{session['id']}"
    assert client.get("/api/study/timer", headers=stranger).json() is None
    assert client.get("/api/study/sessions?search=secret", headers=stranger).json()["total"] == 0
    assert client.get("/api/study/summary", headers=stranger).json()["total_seconds"] == 0
    assert client.patch(url, headers=stranger, json={"learned": "x"}).status_code == 404
    assert client.delete(url, headers=stranger).status_code == 404
    # Using someone else's subject would reveal its name.
    body = {"subject_id": subject(client, me)["id"], "session_type": "coding"}
    assert client.post("/api/study/timer", headers=stranger, json=body).status_code == 404
