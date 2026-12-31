"""Answers one question: checks the limits, runs the agent, and saves the result."""

import logging
import time
from collections.abc import Iterator
from datetime import timedelta
from pathlib import Path
from uuid import UUID

import openai
from langchain_core.messages import (
    AIMessage,
    AIMessageChunk,
    AnyMessage,
    HumanMessage,
    SystemMessage,
)
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents.graph import State, build_graph
from app.agents.model import create_model, explain, is_configured
from app.agents.tools import SOURCES, build_tools
from app.core import clock
from app.core.clock import today_for
from app.core.config import get_settings
from app.core.errors import AppError, ServiceUnavailableError, TooManyRequestsError
from app.models import AssistantRun, AssistantSuggestion, User
from app.schemas.assistant import (
    AssistantStatus,
    ChatEvent,
    DoneEvent,
    ErrorEvent,
    ReadingEvent,
    Source,
    TextEvent,
)
from app.services.conversations import get_conversation, save_exchange

logger = logging.getLogger(__name__)
PROMPT = (Path(__file__).parents[1] / "agents" / "prompt.md").read_text(encoding="utf-8")
CUT_OFF = "\n\n*This answer reached its length limit. Ask for the rest if you need it.*"


def read_status(db: Session, user: User) -> AssistantStatus:
    per_hour = get_settings().assistant_questions_per_hour
    return AssistantStatus(
        configured=is_configured(),
        questions_left=max(0, _questions_left(db, user)),
        questions_per_hour=per_hour,
    )


def _questions_left(db: Session, user: User) -> int:
    settings = get_settings()

    def asked(within: timedelta) -> int:
        query = select(func.count()).where(
            AssistantRun.user_id == user.id, AssistantRun.started_at > clock.now() - within
        )
        return db.scalar(query) or 0

    return min(
        settings.assistant_questions_per_hour - asked(timedelta(hours=1)),
        settings.assistant_questions_per_day - asked(timedelta(days=1)),
    )


def ask(
    db: Session, user: User, conversation_id: UUID | None, question: str
) -> Iterator[ChatEvent]:
    """Everything that can be refused is refused here, before the answer starts."""
    model = create_model()
    history: list[AnyMessage] = []
    if conversation_id:
        history = _history(db, user, conversation_id)
    run = _start_run(db, user)
    today = today_for(user)
    prompt = PROMPT.format(weekday=f"{today:%A}", date=today)
    messages = [SystemMessage(prompt), *history, HumanMessage(question)]

    def answer() -> Iterator[ChatEvent]:
        settings = get_settings()
        started = time.monotonic()
        suggestions: list[AssistantSuggestion] = []
        sources: list[Source] = []
        state: State = {"messages": [], "steps": 0}
        graph = build_graph(
            model,
            build_tools(db, user, suggestions),
            max_steps=settings.assistant_max_steps,
            max_seconds=settings.assistant_max_seconds,
            # Gives the database connection back while the model thinks.
            after_reading=db.commit,
        )
        try:
            for part in graph.stream(
                {"messages": messages, "steps": 0},
                config={"recursion_limit": 2 * settings.assistant_max_steps + 1},
                stream_mode=["messages", "custom", "values"],
                version="v2",
            ):
                if part["type"] == "values":
                    state = part["data"]
                elif part["type"] == "custom":
                    source = SOURCES.get(part["data"])
                    if source and source not in sources:
                        sources.append(source)
                        yield ReadingEvent(source=source)
                elif part["type"] == "messages":
                    chunk = part["data"][0]
                    if isinstance(chunk, AIMessageChunk) and chunk.text:
                        yield TextEvent(text=str(chunk.text))
            text = _final_text(state)
            saved_id = save_exchange(
                db,
                user,
                conversation_id,
                question=question,
                answer=text,
                sources=sources,
                suggestions=suggestions,
            )
            _finish_run(db, run, state, started, "done")
            yield DoneEvent(conversation_id=saved_id)
        except Exception as error:
            db.rollback()
            _finish_run(db, run, state, started, "failed")
            yield ErrorEvent(detail=_message_for(error))

    return answer()


def _start_run(db: Session, user: User) -> AssistantRun:
    """Counted before the model is called, so failed and stopped questions count too."""
    # Questions sent at the same moment wait here for each other, so none slips past the limit.
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    if _questions_left(db, user) <= 0:
        db.rollback()
        raise TooManyRequestsError("You've reached the question limit. Try again in a while.")
    run = AssistantRun(user_id=user.id, started_at=clock.now(), model=get_settings().openai_model)
    db.add(run)
    db.commit()
    return run


def _finish_run(db: Session, run: AssistantRun, state: State, started: float, status: str) -> None:
    usage = [m.usage_metadata for m in state["messages"] if isinstance(m, AIMessage)]
    run.status = status
    run.steps = state["steps"]
    run.input_tokens = sum(item["input_tokens"] for item in usage if item)
    run.output_tokens = sum(item["output_tokens"] for item in usage if item)
    run.milliseconds = round(1000 * (time.monotonic() - started))
    db.commit()
    logger.info(
        "Assistant %s: model %s, %d steps, %d tokens in, %d out, %d ms",
        status,
        run.model,
        run.steps,
        run.input_tokens,
        run.output_tokens,
        run.milliseconds,
    )


def _history(db: Session, user: User, conversation_id: UUID) -> list[AnyMessage]:
    """The last messages only. Old data isn't sent again: the tools read it fresh each time."""
    recent = get_conversation(db, user.id, conversation_id).messages
    recent = recent[-get_settings().assistant_history_messages :]
    return [
        HumanMessage(item.content) if item.role == "user" else AIMessage(item.content)
        for item in recent
    ]


def _final_text(state: State) -> str:
    last = state["messages"][-1]
    text = str(last.text).strip() if isinstance(last, AIMessage) else ""  # never tool data
    if not text:
        raise ServiceUnavailableError(
            "The assistant didn't find an answer. Try asking differently."
        )
    return text + CUT_OFF if last.response_metadata.get("status") == "incomplete" else text


def _message_for(error: Exception) -> str:
    if isinstance(error, openai.OpenAIError):
        error = explain(error)
    if isinstance(error, AppError):
        return error.message
    logger.exception("The assistant failed", exc_info=error)
    return "Something went wrong while answering. Try again."
