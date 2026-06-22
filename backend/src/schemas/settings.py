from typing import Literal, Optional

from pydantic import BaseModel, Field


class ClaudeConfigOut(BaseModel):
    connected: bool
    masked_key: Optional[str] = None
    source: Literal["database", "env", "none"]


class ClaudeApiKeyUpdate(BaseModel):
    api_key: str = Field(..., min_length=10)


class ClaudeTestOut(BaseModel):
    ok: bool
    message: str
