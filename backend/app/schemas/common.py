from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    StringConstraints,
    TypeAdapter,
)

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]
Priority = Annotated[int, Field(ge=1, le=3)]

_http_url = TypeAdapter(HttpUrl)


def _check_link(value: str) -> str:
    """Only http and https. A "javascript:" link would run code when clicked."""
    if value:
        _http_url.validate_python(value)
    return value


Link = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=500), AfterValidator(_check_link)
]


class RequestModel(BaseModel):
    """Rejects unknown fields, so a typo or an attempt to set user_id fails loudly."""

    model_config = ConfigDict(extra="forbid")


class ResponseModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
