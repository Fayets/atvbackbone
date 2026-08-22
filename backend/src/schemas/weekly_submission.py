from datetime import datetime
from typing import Any, Dict

from pydantic import BaseModel, ConfigDict


class SubmissionCreate(BaseModel):
    member_id: int
    week_number: int
    month: int
    year: int
    answers: Dict[str, Any]


class SubmissionUpdate(BaseModel):
    answers: Dict[str, Any]


class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    member_name: str
    week_number: int
    month: int
    year: int
    fusible_ok: bool
    answers: Dict[str, Any]
    submitted_at: datetime
