from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    num: str
    question: str
    type: str
    options: Optional[List[str]] = None
    fields: Optional[List[str]] = None
    order: int
    is_fusible: bool


class FormTemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    member_name: str
    title: str
    description: Optional[str] = None
    questions: List[QuestionOut]
    created_at: datetime
    updated_at: datetime


class QuestionUpdateIn(BaseModel):
    id: Optional[int] = None
    num: str
    question: str
    type: str
    options: Optional[List[str]] = None
    fields: Optional[List[str]] = None
    order: int
    is_fusible: bool = False


class FormTemplateUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    questions: Optional[List[QuestionUpdateIn]] = None
