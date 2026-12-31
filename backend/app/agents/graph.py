"""The loop: the model thinks, asks for data, gets it, and thinks again until it can answer.

        ┌─────────┐  wants data   ┌──────┐
START → │  think  │ ────────────→ │ read │
        └─────────┘ ←──────────── └──────┘
             │ has an answer
             ↓
            END
"""

import time
from collections.abc import Callable
from typing import Annotated, Any, TypedDict

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, AnyMessage, ToolCall, ToolMessage
from langchain_core.tools import BaseTool
from langgraph.config import get_stream_writer
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.graph.state import CompiledStateGraph
from pydantic import ValidationError

from app.core.errors import AppError, ServiceUnavailableError


class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    steps: int


type Graph = CompiledStateGraph[State, None, State, State]


def build_graph(
    model: BaseChatModel,
    tools: list[BaseTool],
    *,
    max_steps: int,
    max_seconds: float,
    after_reading: Callable[[], None],
) -> Graph:
    by_name = {tool.name: tool for tool in tools}
    deadline = time.monotonic() + max_seconds
    may_read = model.bind_tools(tools)
    must_answer = model.bind_tools(tools, tool_choice="none")

    def think(state: State) -> dict[str, Any]:
        if time.monotonic() > deadline:
            raise ServiceUnavailableError("The answer took too long. Try a smaller question.")
        steps = state["steps"] + 1
        # On the last step the model can't ask for more, so every question gets an answer.
        chosen = may_read if steps < max_steps else must_answer
        return {"messages": [chosen.invoke(state["messages"])], "steps": steps}

    def read(state: State) -> dict[str, Any]:
        """One at a time, because a database session can't be shared between threads."""
        tell = get_stream_writer()
        results = []
        for call in _calls(state):
            tell(call["name"])
            results.append(_run(by_name, call))
        after_reading()
        return {"messages": results}

    def next_step(state: State) -> str:
        return "read" if _calls(state) and state["steps"] < max_steps else END

    graph = StateGraph(State)
    graph.add_node("think", think)
    graph.add_node("read", read)
    graph.add_edge(START, "think")
    graph.add_conditional_edges("think", next_step, ["read", END])
    graph.add_edge("read", "think")
    return graph.compile()


def _calls(state: State) -> list[ToolCall]:
    last = state["messages"][-1]
    return last.tool_calls if isinstance(last, AIMessage) else []


def _run(tools: dict[str, BaseTool], call: ToolCall) -> ToolMessage:
    """A mistake by the model goes back to the model, so it can correct itself."""
    try:
        tool = tools.get(call["name"])
        if tool is None:
            raise AppError("There is no such tool.")
        content, status = str(tool.invoke(call["args"])), "success"
    except AppError as error:
        content, status = error.message, "error"
    except ValidationError as error:
        problems = [f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in error.errors()]
        content, status = "Not accepted. " + "; ".join(problems), "error"
    return ToolMessage(content, tool_call_id=call["id"], name=call["name"], status=status)
