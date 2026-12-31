"""The assistant, with a scripted model in place of OpenAI."""

import json
from collections.abc import Callable
from typing import Any
from uuid import uuid4

import httpx2
import openai
import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage, ToolMessage
from langchain_openai import ChatOpenAI
from langsmith.utils import tracing_is_enabled
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents.graph import State
from app.agents.model import create_model
from app.core.config import get_settings
from app.core.errors import ServiceUnavailableError
from app.models import AssistantRun, Conversation, Goal, Project
from app.services.assistant import _final_text
from tests.conftest import Clock, Headers
from tests.fake_model import FakeModel, use
from tests.test_applications import add_application
from tests.test_goals import add_goal
from tests.test_projects import add_project
from tests.test_skills import add_evidence, add_skill


def ask(
    client: TestClient, headers: Headers, message: str = "Hello", chat: str | None = None
) -> list[dict[str, Any]]:
    body = {"message": message, "conversation_id": chat}
    response = client.post("/api/assistant/chat", headers=headers, json=body)
    assert response.status_code == 200, response.text
    return [json.loads(line) for line in response.text.splitlines()]


def read_chat(client: TestClient, headers: Headers, events: list[dict[str, Any]]) -> Any:
    chat = events[-1]["conversation_id"]
    return client.get(f"/api/assistant/conversations/{chat}", headers=headers).json()


def tool_results(model: FakeModel, call: int = 1) -> list[Any]:
    return [m for m in model._asked[call] if m.type == "tool"]


GOAL = {"title": "Build a retriever", "category": "project", "due_date": "2026-03-12"}


def test_answer_is_streamed_and_saved(client: TestClient, me: Headers, model: FakeModel) -> None:
    model.will(AIMessage("RAG adds search to a model."))
    events = ask(client, me, "  What is RAG?  ")
    assert [event["type"] for event in events] == ["text"] * 6 + ["done"]
    assert "".join(event["text"] for event in events[:-1]).strip() == "RAG adds search to a model."

    chat = read_chat(client, me, events)
    assert chat["title"] == "What is RAG?"
    assert [(m["role"], m["content"], m["sources"]) for m in chat["messages"]] == [
        ("user", "What is RAG?", []),
        ("assistant", "RAG adds search to a model.", []),
    ]


def test_tools_read_only_my_data(
    client: TestClient,
    me: Headers,
    sign_in: Callable[..., Headers],
    model: FakeModel,
    clock: Clock,
) -> None:
    add_goal(client, me, "Read a paper", "2026-03-09")
    skill = add_skill(client, me)
    add_evidence(client, me, skill, "exercise")
    add_project(client, me)
    add_application(client, me, recruiter="Private Person", contact="p@example.com", notes="shh")
    stranger = sign_in()
    add_goal(client, stranger, "Secret goal", "2026-03-09")
    add_project(client, stranger, "Secret project")
    add_application(client, stranger, "Secret company")

    everything = ("read_today", "read_week", "read_progress", "read_skills", "read_projects")
    model.will(use(*[(name, {}) for name in (*everything, "read_job_search")]), AIMessage("Done."))
    events = ask(client, me, "How am I doing?")
    sources = ["today", "week", "progress", "skills", "projects", "applications"]
    assert [event["source"] for event in events if event["type"] == "reading"] == sources
    assert read_chat(client, me, events)["messages"][1]["sources"] == sources

    results = tool_results(model)
    assert all(result.status == "success" for result in results)
    text = " ".join(result.content for result in results)
    assert "Read a paper" in text and "RAG" in text and "Acme" in text
    for private in ("Secret", "Private Person", "p@example.com", "shh"):
        assert private not in text
    today = json.loads(results[0].content)
    assert today["goals_for_today"][0]["late"] is True
    assert today["daily_study_target"] == "not set"


def test_the_prompt_has_the_local_date(
    client: TestClient, me: Headers, model: FakeModel, clock: Clock
) -> None:
    model.will(AIMessage("Hi."))
    ask(client, me)
    prompt = str(model._asked[0][0].content)
    assert "It is Wednesday, 2026-03-11" in prompt  # still Tuesday in UTC


def test_suggestions_need_a_click(
    client: TestClient, me: Headers, model: FakeModel, db: Session, clock: Clock
) -> None:
    project = {"name": "Agent lab", "description": "Practice tools", "category": "agents"}
    model.will(use(("suggest_goal", GOAL), ("suggest_project", project)), AIMessage("Two ideas."))
    chat = read_chat(client, me, ask(client, me, "Plan my week"))
    goal, idea = chat["messages"][1]["suggestions"]
    assert (goal["kind"], goal["status"], idea["kind"]) == ("goal", "pending", "project")
    assert db.scalar(select(func.count()).select_from(Goal)) == 0
    assert db.scalar(select(func.count()).select_from(Project)) == 0

    url = "/api/assistant/suggestions"
    first = client.post(f"{url}/{goal['id']}/accept", headers=me).json()
    second = client.post(f"{url}/{goal['id']}/accept", headers=me).json()
    assert first == second and first["status"] == "accepted"
    goals = client.get("/api/goals", headers=me).json()
    assert [(g["id"], g["title"]) for g in goals] == [
        (first["created_item_id"], "Build a retriever")
    ]
    assert client.post(f"{url}/{goal['id']}/dismiss", headers=me).status_code == 409

    dismissed = client.post(f"{url}/{idea['id']}/dismiss", headers=me).json()
    assert dismissed["status"] == "dismissed"
    assert client.post(f"{url}/{idea['id']}/accept", headers=me).status_code == 409
    assert client.get("/api/projects", headers=me).json() == []


def test_an_old_suggestion_is_added_for_today(
    client: TestClient, me: Headers, model: FakeModel, clock: Clock
) -> None:
    model.will(use(("suggest_goal", GOAL)), AIMessage("One idea."))
    chat = read_chat(client, me, ask(client, me))
    clock.move(days=10)
    suggestion = chat["messages"][1]["suggestions"][0]["id"]
    client.post(f"/api/assistant/suggestions/{suggestion}/accept", headers=me)
    assert client.get("/api/goals", headers=me).json()[0]["due_date"] == "2026-03-21"


@pytest.mark.parametrize(
    ("name", "args", "problem"),
    [
        ("suggest_goal", {**GOAL, "due_date": "2026-03-01"}, "in the past"),
        ("suggest_goal", {**GOAL, "category": "world peace"}, "category"),
        ("suggest_goal", {**GOAL, "user_id": str(uuid4())}, "user_id"),
        ("read_week", {"weeks_ago": 9999}, "weeks_ago"),
        ("delete_everything", {}, "no such tool"),
    ],
)
def test_mistakes_go_back_to_the_model(
    client: TestClient,
    me: Headers,
    model: FakeModel,
    clock: Clock,
    name: str,
    args: dict[str, Any],
    problem: str,
) -> None:
    model.will(use((name, args)), AIMessage("Sorry."))
    chat = read_chat(client, me, ask(client, me))
    (result,) = tool_results(model)
    assert result.status == "error" and problem in result.content
    assert chat["messages"][1]["suggestions"] == []


def test_at_most_three_suggestions(
    client: TestClient, me: Headers, model: FakeModel, clock: Clock
) -> None:
    model.will(use(*[("suggest_goal", GOAL)] * 4), AIMessage("Three ideas."))
    chat = read_chat(client, me, ask(client, me))
    assert len(chat["messages"][1]["suggestions"]) == 3
    assert "already" in tool_results(model)[3].content


def test_the_loop_stops(
    client: TestClient, me: Headers, model: FakeModel, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "assistant_max_steps", 3)
    again = use(("read_skills", {}))
    model.will(again, use(("read_skills", {})), AIMessage("That's enough reading."))
    assert ask(client, me)[-1]["type"] == "done"
    assert model._choices == [None, None, "none"]  # no more tools on the last step

    # A model that ignores this gets an error instead of another round.
    model.will(use(("read_skills", {})), use(("read_skills", {})), use(("read_skills", {})))
    assert ask(client, me)[-1]["type"] == "error"
    runs = db.scalars(select(AssistantRun).order_by(AssistantRun.started_at)).all()
    assert [(run.status, run.steps, run.input_tokens) for run in runs] == [
        ("done", 3, 300),
        ("failed", 3, 300),
    ]


def test_a_question_can_take_too_long(
    client: TestClient, me: Headers, model: FakeModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "assistant_max_seconds", -1)
    model.will(AIMessage("Never sent."))
    assert "too long" in ask(client, me)[-1]["detail"]


def test_the_conversation_goes_along(
    client: TestClient, me: Headers, model: FakeModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "assistant_history_messages", 2)
    chat = None
    for number in range(3):
        model.will(AIMessage(f"Answer {number}"))
        chat = ask(client, me, f"Question {number}", chat)[-1]["conversation_id"]
    assert [m.content for m in model._asked[-1][1:]] == ["Question 1", "Answer 1", "Question 2"]
    assert len(client.get("/api/assistant/conversations", headers=me).json()) == 1


def api_error(kind: type[openai.APIStatusError], status: int, code: str) -> openai.APIStatusError:
    response = httpx2.Response(status, request=httpx2.Request("POST", "http://openai.test"))
    return kind("Contains sk-secret", response=response, body={"code": code})


@pytest.mark.parametrize(
    ("error", "message"),
    [
        (api_error(openai.AuthenticationError, 401, "invalid_api_key"), "didn't accept"),
        (api_error(openai.RateLimitError, 429, "insufficient_quota"), "no credit"),
        (api_error(openai.RateLimitError, 429, "rate_limit_exceeded"), "Wait a minute"),
        (api_error(openai.NotFoundError, 404, "model_not_found"), "OPENAI_MODEL"),
        (openai.APITimeoutError(httpx2.Request("POST", "http://openai.test")), "too long"),
        (RuntimeError("secret detail"), "Something went wrong"),
    ],
)
def test_failures_are_explained_and_nothing_is_saved(
    client: TestClient,
    me: Headers,
    model: FakeModel,
    db: Session,
    error: Exception,
    message: str,
) -> None:
    model.will(error)
    (event,) = ask(client, me)
    assert event["type"] == "error" and message in event["detail"]
    assert "secret" not in event["detail"]
    assert db.scalar(select(func.count()).select_from(Conversation)) == 0
    assert db.scalar(select(AssistantRun.status)) == "failed"


def test_empty_and_cut_off_answers(client: TestClient, me: Headers, model: FakeModel) -> None:
    model.will(AIMessage(""))
    assert ask(client, me)[-1]["type"] == "error"
    model.will(AIMessage("Half an", response_metadata={"status": "incomplete"}))
    chat = read_chat(client, me, ask(client, me))
    assert "length limit" in chat["messages"][1]["content"]


def test_question_limits(
    client: TestClient,
    me: Headers,
    sign_in: Callable[..., Headers],
    model: FakeModel,
    clock: Clock,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(get_settings(), "assistant_questions_per_hour", 2)
    monkeypatch.setattr(get_settings(), "assistant_questions_per_day", 3)

    def try_one(headers: Headers) -> int:
        model.will(AIMessage("Hi."))
        body = {"message": "Hello"}
        return client.post("/api/assistant/chat", headers=headers, json=body).status_code

    assert [try_one(me) for _ in range(3)] == [200, 200, 429]
    for chat in client.get("/api/assistant/conversations", headers=me).json():
        client.delete(f"/api/assistant/conversations/{chat['id']}", headers=me)
    assert try_one(me) == 429  # deleting chats doesn't help
    assert try_one(sign_in()) == 200  # everyone has their own limit
    assert client.get("/api/assistant", headers=me).json() == {
        "configured": True,
        "questions_left": 0,
        "questions_per_hour": 2,
    }
    clock.move(hours=2)
    assert [try_one(me) for _ in range(2)] == [200, 429]  # now the daily limit counts


def test_chats_are_private(
    client: TestClient, me: Headers, sign_in: Callable[..., Headers], model: FakeModel, clock: Clock
) -> None:
    model.will(use(("suggest_goal", GOAL)), AIMessage("One idea."))
    events = ask(client, me)
    chat = events[-1]["conversation_id"]
    suggestion = read_chat(client, me, events)["messages"][1]["suggestions"][0]["id"]
    stranger, base = sign_in(), "/api/assistant"
    url = f"{base}/conversations/{chat}"
    body = {"message": "Continue", "conversation_id": chat}
    for response in (
        client.get(url, headers=stranger),
        client.patch(url, headers=stranger, json={"title": "Mine"}),
        client.delete(url, headers=stranger),
        client.post(f"{base}/chat", headers=stranger, json=body),
        client.post(f"{base}/suggestions/{suggestion}/accept", headers=stranger),
        client.post(f"{base}/suggestions/{suggestion}/dismiss", headers=stranger),
    ):
        assert response.status_code == 404
    assert client.get(f"{base}/conversations", headers=stranger).json() == []
    assert client.post(f"{base}/chat", json=body).status_code == 401


def test_rename_delete_and_export(
    client: TestClient, me: Headers, model: FakeModel, clock: Clock
) -> None:
    model.will(use(("suggest_goal", GOAL)), AIMessage("One idea."))
    chat = ask(client, me, "long " * 30)[-1]["conversation_id"]
    url = f"/api/assistant/conversations/{chat}"
    assert len(client.get(url, headers=me).json()["title"]) <= 60
    assert client.patch(url, headers=me, json={"title": "Plans"}).json()["title"] == "Plans"
    assert client.patch(url, headers=me, json={"title": "  "}).status_code == 422

    export = client.get("/api/me/export", headers=me).json()
    counts = {name: len(export[name]) for name in export if name.startswith(("ass", "conv"))}
    assert counts == {
        "conversations": 1,
        "assistant_messages": 2,
        "assistant_suggestions": 1,
        "assistant_runs": 1,
    }
    assert client.delete(url, headers=me).status_code == 204
    assert client.get(url, headers=me).status_code == 404


@pytest.mark.parametrize("message", ["", "   ", "x" * 2001])
def test_bad_questions(client: TestClient, me: Headers, model: FakeModel, message: str) -> None:
    response = client.post("/api/assistant/chat", headers=me, json={"message": message})
    assert response.status_code == 422


def test_without_a_key(client: TestClient, me: Headers, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(get_settings(), "openai_api_key", type(get_settings().openai_api_key)(""))
    assert client.get("/api/assistant", headers=me).json()["configured"] is False
    response = client.post("/api/assistant/chat", headers=me, json={"message": "Hi"})
    assert response.status_code == 503 and "OPENAI_API_KEY" in response.json()["detail"]


def test_openai_keeps_nothing_and_nobody_else_listens() -> None:
    model = create_model()
    assert isinstance(model, ChatOpenAI)
    assert model.store is False
    assert "not-a-real-key" not in repr(model)
    assert tracing_is_enabled() is False


def test_tool_data_is_never_saved_as_the_answer() -> None:
    state: State = {"messages": [ToolMessage('{"goals": []}', tool_call_id="1")], "steps": 1}
    with pytest.raises(ServiceUnavailableError):
        _final_text(state)


def test_the_log_has_the_cost_but_not_the_conversation(
    client: TestClient, me: Headers, model: FakeModel, caplog: pytest.LogCaptureFixture
) -> None:
    model.will(AIMessage("A private answer"))
    ask(client, me, "A private question")
    assert "100 tokens in, 10 out" in caplog.text
    assert "private" not in caplog.text
