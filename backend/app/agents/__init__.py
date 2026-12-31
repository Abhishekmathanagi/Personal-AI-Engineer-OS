"""The AI assistant: a model that can read the user's data and suggest, but never change it."""

import os

# LangChain can send every conversation to LangSmith, a separate service, when these are set on the
# computer. This is private career data, so that stays off here.
for _name in ("LANGSMITH_TRACING", "LANGSMITH_TRACING_V2", "LANGCHAIN_TRACING_V2"):
    os.environ[_name] = "false"
