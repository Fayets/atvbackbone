from typing import Literal

from pydantic import BaseModel, Field, field_validator

ClaudeArea = Literal["integrante", "equipo"]


class ClaudeTestRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=200_000)
    system: str | None = Field(default=None, max_length=50_000)
    model: str | None = None
    max_tokens: int = Field(default=21_333, ge=1, le=21_333)


class ClaudeContextRequest(BaseModel):
    context: str = Field(min_length=1, max_length=200_000)


class ClaudeMemberQueryRequest(BaseModel):
    member_id: int
    area: ClaudeArea = "integrante"
    prompt: str = Field(min_length=1, max_length=20_000)
    system_instruction: str | None = Field(default=None, max_length=50_000)
    include_submissions: bool = True
    include_role_doc: bool = True
    include_dailys: bool = False
    month: int | None = Field(default=None, ge=1, le=12)
    year: int | None = Field(default=None, ge=2020, le=2100)
    max_tokens: int = Field(default=16_384, ge=1, le=64_000)


ReportType = Literal["weekly", "monthly"]


class ClaudeTeamQueryRequest(BaseModel):
    area: ClaudeArea = "equipo"
    prompt: str = Field(min_length=1, max_length=20_000)
    system_instruction: str | None = Field(default=None, max_length=50_000)
    report_type: ReportType = "monthly"
    week_number: int | None = Field(default=None, ge=1, le=4)
    include_submissions: bool = True
    include_role_docs: bool = False
    month: int | None = Field(default=None, ge=1, le=12)
    year: int | None = Field(default=None, ge=2020, le=2100)
    max_tokens: int = Field(default=16_384, ge=1, le=64_000)


class ClaudeGenerationResponse(BaseModel):
    text: str
    model: str
    stop_reason: str | None = None
    input_tokens: int | None = None
    output_tokens: int | None = None
    cost_usd: float | None = None


class ClaudeAreaPromptItem(BaseModel):
    area: ClaudeArea
    instruction: str = Field(min_length=1, max_length=50_000)

    @field_validator("instruction")
    @classmethod
    def instruction_strip(cls, v: str) -> str:
        s = (v or "").strip()
        if not s:
            raise ValueError("La instrucción no puede estar vacía.")
        return s


class ClaudeAreaPromptsResponse(BaseModel):
    items: list[ClaudeAreaPromptItem]


class ClaudeAreaPromptsUpdateRequest(BaseModel):
    items: list[ClaudeAreaPromptItem] = Field(min_length=1, max_length=10)


class ClaudePromptPresetItem(BaseModel):
    area: ClaudeArea
    system_instruction: str = Field(min_length=1, max_length=50_000)
    user_prompt: str = Field(min_length=1, max_length=20_000)

    @field_validator("system_instruction", "user_prompt")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        s = (v or "").strip()
        if not s:
            raise ValueError("El campo no puede estar vacío.")
        return s


class ClaudePromptPresetsResponse(BaseModel):
    items: list[ClaudePromptPresetItem]


class ClaudePromptPresetsUpdateRequest(BaseModel):
    items: list[ClaudePromptPresetItem] = Field(min_length=1, max_length=10)


class ClaudeBalanceUpdateRequest(BaseModel):
    balance_usd: float = Field(ge=0)


class ClaudeBalanceResponse(BaseModel):
    balance_usd: float
    baseline_spent_usd: float
    spent_since_reset_usd: float
    remaining_usd: float


class ClaudeDailyCostPoint(BaseModel):
    date_key: str
    label: str
    cost_usd: float
    input_tokens: int
    output_tokens: int
    total_tokens: int


class ClaudeStatsResponse(BaseModel):
    month_spent_usd: float
    month_input_tokens: int
    month_output_tokens: int
    daily_series: list[ClaudeDailyCostPoint]
