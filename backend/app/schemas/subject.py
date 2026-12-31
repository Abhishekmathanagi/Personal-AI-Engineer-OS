from uuid import UUID

from app.schemas.common import Name, RequestModel, ResponseModel


class TopicRead(ResponseModel):
    id: UUID
    name: str


class SubjectRead(ResponseModel):
    id: UUID
    name: str
    topics: list[TopicRead]


class NameInput(RequestModel):
    """Creates or renames a subject or topic."""

    name: Name
