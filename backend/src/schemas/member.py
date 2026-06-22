from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class MemberCreate(BaseModel):
    name: str
    initials: str
    role: str
    photo_url: Optional[str] = None


class MemberUpdate(BaseModel):
    name: Optional[str] = None
    initials: Optional[str] = None
    role: Optional[str] = None
    photo_url: Optional[str] = None


class MemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    initials: str
    role: str
    photo_url: Optional[str] = None
    has_role_document: bool = False
    created_at: datetime
