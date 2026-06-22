from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

ReportType = Literal["weekly", "monthly"]


class ClaudeReportCreate(BaseModel):
    report_type: ReportType
    week_number: Optional[int] = Field(default=None, ge=1, le=4)
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020, le=2100)
    html_content: str = Field(..., min_length=1)
    model: Optional[str] = None
    input_tokens: int = 0
    output_tokens: int = 0
    cost_usd: float = 0


class ClaudeReportOut(BaseModel):
    id: int
    report_type: ReportType
    week_number: Optional[int]
    month: int
    year: int
    title: str
    summary: str
    html_content: str
    model: Optional[str] = None
    input_tokens: int
    output_tokens: int
    cost_usd: float
    created_at: datetime

    model_config = {"from_attributes": True}


class ClaudeReportListItem(BaseModel):
    id: int
    report_type: ReportType
    week_number: Optional[int]
    month: int
    year: int
    title: str
    summary: str
    model: Optional[str] = None
    cost_usd: float
    created_at: datetime
