"""Settings, read from environment variables or the .env file in the project root."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, extra="ignore")

    database_url: str
    # The frontend uses the same address, so one line in .env serves both.
    supabase_url: str = Field(
        default="", validation_alias=AliasChoices("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL")
    )
    cors_origins: str = "http://localhost:3000"

    # The assistant. Without a key, the rest of the app works and the chat explains what is missing.
    openai_api_key: SecretStr = SecretStr("")
    openai_base_url: str | None = None  # only the tests change this
    openai_model: str = "gpt-6-luna"
    openai_reasoning_effort: Literal["none", "low", "medium", "high"] = "low"
    openai_max_output_tokens: int = 4000  # includes the model's hidden reasoning
    openai_timeout_seconds: float = 60  # for one call
    openai_max_retries: int = 2
    assistant_max_steps: int = 5  # calls to the model for one question
    assistant_max_seconds: float = 150  # for one question
    assistant_questions_per_hour: int = 20
    assistant_questions_per_day: int = 60
    assistant_history_messages: int = 12  # how much of the conversation the model sees again

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: str) -> str:
        """Hosting services give postgres:// URLs, but SQLAlchemy needs the driver name."""
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value

    @field_validator("supabase_url")
    @classmethod
    def drop_trailing_slash(cls, value: str) -> str:
        return value.strip().rstrip("/")

    @property
    def cors_origin_list(self) -> list[str]:
        return [url.strip().rstrip("/") for url in self.cors_origins.split(",") if url.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
