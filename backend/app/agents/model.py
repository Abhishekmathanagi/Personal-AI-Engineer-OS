"""The connection to OpenAI. Everything that can change is in app/core/config.py."""

import logging

import openai
from langchain_core.language_models import BaseChatModel
from langchain_openai import ChatOpenAI

from app.core.config import get_settings
from app.core.errors import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)


def is_configured() -> bool:
    return bool(get_settings().openai_api_key.get_secret_value().strip())


def create_model() -> BaseChatModel:
    if not is_configured():
        raise ServiceUnavailableError(
            "The assistant needs an OpenAI API key. Add OPENAI_API_KEY to the .env file, "
            "then restart the app."
        )
    settings = get_settings()
    return ChatOpenAI(
        model=settings.openai_model,
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        max_tokens=settings.openai_max_output_tokens,
        timeout=settings.openai_timeout_seconds,
        max_retries=settings.openai_max_retries,
        streaming=True,
        use_responses_api=True,
        reasoning={"effort": settings.openai_reasoning_effort},
        # OpenAI doesn't keep the conversation. The model's reasoning comes back encrypted instead,
        # and goes along with the next call for the same question.
        store=False,
        include=["reasoning.encrypted_content"],
    )


def explain(error: openai.OpenAIError) -> AppError:
    """A message that is safe to show. The log gets the kind of error, never the conversation."""
    code = getattr(error, "code", None)
    logger.warning(
        "OpenAI error: %s, code %s, request %s",
        type(error).__name__,
        code,
        getattr(error, "request_id", None),
    )
    match error:
        case openai.AuthenticationError():
            text = "OpenAI didn't accept the API key. Check OPENAI_API_KEY in the .env file."
        case openai.RateLimitError() if code == "insufficient_quota":
            text = "The OpenAI account has no credit left. Add some on the OpenAI billing page."
        case openai.RateLimitError():
            text = "OpenAI is getting too many requests. Wait a minute, then try again."
        case openai.NotFoundError() | openai.PermissionDeniedError():
            text = "This OpenAI account can't use the chosen model. Check OPENAI_MODEL in .env."
        case openai.APITimeoutError():
            text = "OpenAI took too long to answer. Try again."
        case openai.APIConnectionError():
            text = "Can't reach OpenAI. Check your internet connection."
        case _:
            text = "OpenAI had a problem with this question. Try again."
    return ServiceUnavailableError(text)
