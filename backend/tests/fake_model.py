"""A scripted model in place of OpenAI."""

from collections.abc import Iterator, Sequence
from typing import Any
from uuid import uuid4

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult
from pydantic import PrivateAttr

type Reply = AIMessage | Exception


class FakeModel(BaseChatModel):
    """Says what the test tells it to, and remembers what it was asked."""

    _replies: list[Reply] = PrivateAttr(default_factory=list)
    _asked: list[list[BaseMessage]] = PrivateAttr(default_factory=list)
    _choices: list[Any] = PrivateAttr(default_factory=list)

    @property
    def _llm_type(self) -> str:
        return "fake"

    def bind_tools(self, tools: Sequence[Any], *, tool_choice: Any = None, **_: Any) -> Any:
        return self.bind(tool_choice=tool_choice)

    def _generate(self, messages: list[BaseMessage], *_: Any, **kwargs: Any) -> ChatResult:
        reply = self._next(messages, kwargs)
        return ChatResult(generations=[ChatGeneration(message=reply)])

    def _stream(
        self, messages: list[BaseMessage], *_: Any, **kwargs: Any
    ) -> Iterator[ChatGenerationChunk]:
        reply = self._next(messages, kwargs)
        for word in str(reply.content).split(" ") if reply.content else []:
            yield ChatGenerationChunk(message=AIMessageChunk(word + " "))
        end = AIMessageChunk(
            "",
            tool_calls=reply.tool_calls,
            usage_metadata={"input_tokens": 100, "output_tokens": 10, "total_tokens": 110},
            response_metadata=reply.response_metadata,
        )
        yield ChatGenerationChunk(message=end)

    def _next(self, messages: list[BaseMessage], kwargs: dict[str, Any]) -> AIMessage:
        self._asked.append(messages)
        self._choices.append(kwargs.get("tool_choice"))
        reply = self._replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    def will(self, *replies: Reply) -> None:
        self._replies = list(replies)


def use(*calls: tuple[str, dict[str, Any]]) -> AIMessage:
    """A reply that asks for tools."""
    return AIMessage("", tool_calls=[{"name": n, "args": a, "id": uuid4().hex} for n, a in calls])
