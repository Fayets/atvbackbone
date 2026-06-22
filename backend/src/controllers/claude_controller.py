import logging
from typing import Literal

from fastapi import APIRouter, Body, HTTPException, Query
from fastapi.responses import StreamingResponse

from src.schemas.claude import (
    ClaudeAreaPromptsResponse,
    ClaudeAreaPromptsUpdateRequest,
    ClaudeBalanceResponse,
    ClaudeBalanceUpdateRequest,
    ClaudeContextRequest,
    ClaudeGenerationResponse,
    ClaudeMemberQueryRequest,
    ClaudePromptPresetsResponse,
    ClaudePromptPresetsUpdateRequest,
    ClaudeStatsResponse,
    ClaudeTeamQueryRequest,
    ClaudeTestRequest,
)
from src.schemas.claude_report import ClaudeReportCreate, ClaudeReportListItem, ClaudeReportOut
from src.services.claude_report_service import ClaudeReportServices
from src.services.claude_service import ClaudeServices

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/claude", tags=["claude"])
_service = ClaudeServices()
_report_service = ClaudeReportServices()


@router.post("/test", response_model=ClaudeGenerationResponse)
async def claude_test(body: ClaudeTestRequest) -> ClaudeGenerationResponse:
    try:
        return await _service.test_prompt(body)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al invocar Claude.")


@router.post("/members/summary", response_model=ClaudeGenerationResponse)
async def claude_member_summary(body: ClaudeContextRequest) -> ClaudeGenerationResponse:
    try:
        return await _service.member_summary(body)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al generar el resumen.")


@router.post("/members/insights", response_model=ClaudeGenerationResponse)
async def claude_member_insights(body: ClaudeContextRequest) -> ClaudeGenerationResponse:
    try:
        return await _service.member_insights(body)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al generar insights.")


@router.post("/members/query", response_model=ClaudeGenerationResponse)
async def claude_member_query(body: ClaudeMemberQueryRequest) -> ClaudeGenerationResponse:
    try:
        return await _service.member_query(body)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        logger.exception("claude_member_query: %s", e)
        raise HTTPException(status_code=500, detail="Error inesperado al consultar Claude.") from e


@router.post("/members/query/stream")
async def claude_member_query_stream(body: ClaudeMemberQueryRequest) -> StreamingResponse:
    async def ndjson_body():
        async for line in _service.iter_member_query_ndjson(body):
            yield line.encode("utf-8")

    return StreamingResponse(
        ndjson_body(),
        media_type="application/x-ndjson; charset=utf-8",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/team/query", response_model=ClaudeGenerationResponse)
async def claude_team_query(body: ClaudeTeamQueryRequest) -> ClaudeGenerationResponse:
    try:
        return await _service.team_query(body)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        logger.exception("claude_team_query: %s", e)
        raise HTTPException(status_code=500, detail="Error inesperado al consultar Claude.") from e


@router.post("/team/query/stream")
async def claude_team_query_stream(body: ClaudeTeamQueryRequest) -> StreamingResponse:
    async def ndjson_body():
        async for line in _service.iter_team_query_ndjson(body):
            yield line.encode("utf-8")

    return StreamingResponse(
        ndjson_body(),
        media_type="application/x-ndjson; charset=utf-8",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/prompt-presets", response_model=ClaudePromptPresetsResponse)
def claude_list_prompt_presets() -> ClaudePromptPresetsResponse:
    try:
        return _service.list_prompt_presets()
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al listar prompts.")


@router.put("/prompt-presets", response_model=ClaudePromptPresetsResponse)
def claude_update_prompt_presets(body: ClaudePromptPresetsUpdateRequest) -> ClaudePromptPresetsResponse:
    try:
        return _service.update_prompt_presets(body)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al guardar prompts.")


@router.get("/area-prompts", response_model=ClaudeAreaPromptsResponse)
def claude_list_area_prompts() -> ClaudeAreaPromptsResponse:
    try:
        return _service.list_area_prompts()
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al listar instrucciones.")


@router.put("/area-prompts", response_model=ClaudeAreaPromptsResponse)
def claude_update_area_prompts(body: ClaudeAreaPromptsUpdateRequest) -> ClaudeAreaPromptsResponse:
    try:
        return _service.update_area_prompts(body)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al guardar instrucciones.")


@router.get("/members/query/system-instruction")
def claude_system_instruction(
    area: Literal["integrante", "equipo"] = Query(default="integrante"),
) -> dict[str, str]:
    try:
        return {"system_instruction": _service.get_query_system_instruction(area)}
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al obtener la instrucción.")


@router.get("/stats", response_model=ClaudeStatsResponse)
def claude_stats(days: int = Query(default=14, ge=1, le=90)) -> ClaudeStatsResponse:
    try:
        return _service.get_stats(days=days)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener estadísticas: {e}") from e


@router.get("/balance", response_model=ClaudeBalanceResponse)
def claude_balance() -> ClaudeBalanceResponse:
    try:
        return _service.get_balance()
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener saldo: {e}") from e


@router.post("/balance/reset", response_model=ClaudeBalanceResponse)
def claude_balance_reset(body: ClaudeBalanceUpdateRequest) -> ClaudeBalanceResponse:
    try:
        return _service.reset_balance(body)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al actualizar saldo: {e}") from e


@router.get("/reports", response_model=list[ClaudeReportListItem])
def claude_list_reports() -> list[ClaudeReportListItem]:
    try:
        return _report_service.list_reports()
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al listar reportes: {e}") from e


@router.get("/reports/{report_id}", response_model=ClaudeReportOut)
def claude_get_report(report_id: int) -> ClaudeReportOut:
    try:
        return _report_service.get_report(report_id)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener reporte: {e}") from e


@router.post("/reports", response_model=ClaudeReportOut)
def claude_create_report(body: ClaudeReportCreate) -> ClaudeReportOut:
    try:
        return _report_service.create_report(body)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al guardar reporte: {e}") from e


@router.delete("/reports/{report_id}", status_code=204)
def claude_delete_report(report_id: int) -> None:
    try:
        _report_service.delete_report(report_id)
    except HTTPException as exc:
        raise exc
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al eliminar reporte: {e}") from e
