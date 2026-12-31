"""The documentation has to follow the code. These fail when something new isn't described."""

from pathlib import Path

from app.main import app
from app.models import Base

DOCS = Path(__file__).parents[2] / "docs"


def test_every_endpoint_is_documented() -> None:
    text = (DOCS / "api-documentation.md").read_text(encoding="utf-8")
    endpoints = {
        f"`{method.upper()} {path}`"
        for path, methods in app.openapi()["paths"].items()
        for method in methods
    }
    assert {endpoint for endpoint in endpoints if endpoint not in text} == set()
    assert text.count("| `") == len(endpoints), "The page describes an endpoint that is gone."


def test_every_table_is_documented() -> None:
    text = (DOCS / "database-schema.md").read_text(encoding="utf-8")
    assert {table for table in Base.metadata.tables if f"| `{table}` |" not in text} == set()
    assert text.count("\n| `") == len(Base.metadata.tables), "The page describes an old table."
