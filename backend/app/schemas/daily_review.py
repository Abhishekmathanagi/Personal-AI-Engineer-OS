from datetime import date

from app.schemas.common import LongText, RequestModel, ResponseModel


class ReviewInput(RequestModel):
    accomplished: LongText = ""
    missed: LongText = ""
    blocker: LongText = ""
    learned: LongText = ""
    improve: LongText = ""


class ReviewRead(ResponseModel):
    review_date: date
    accomplished: str
    missed: str
    blocker: str
    learned: str
    improve: str
