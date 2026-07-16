from typing import Annotated, Literal, Optional, Union

from decouple import config
from fastapi import APIRouter, Depends, Header, HTTPException, Query

from src.schemas.agent import (
    ConclusionOut,
    EquipoCumplimientoOut,
    FormularioOut,
    IntegranteFichaOut,
    IntegranteMatchOut,
)
from src.services.agent_service import AgentService

router = APIRouter(prefix="/agent", tags=["agent"])
service = AgentService()


def require_agent_key(
    x_agent_key: Annotated[Optional[str], Header(alias="X-Agent-Key")] = None,
) -> None:
    expected = config("AGENT_API_KEY", default="").strip()
    if not expected or not x_agent_key or x_agent_key.strip() != expected:
        raise HTTPException(status_code=401, detail="X-Agent-Key inválida o ausente.")


@router.get(
    "/equipo",
    response_model=EquipoCumplimientoOut,
    dependencies=[Depends(require_agent_key)],
)
def agent_equipo(
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
) -> EquipoCumplimientoOut:
    return service.get_equipo(month=month, year=year)


@router.get(
    "/integrante",
    response_model=None,
    dependencies=[Depends(require_agent_key)],
)
def agent_integrante(
    nombre: Optional[str] = Query(default=None),
    id: Optional[int] = Query(default=None, ge=1),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
) -> Union[IntegranteFichaOut, list[IntegranteMatchOut]]:
    return service.get_integrante(
        member_id=id,
        nombre=nombre,
        month=month,
        year=year,
    )


@router.get(
    "/formulario",
    response_model=None,
    dependencies=[Depends(require_agent_key)],
)
def agent_formulario(
    nombre: Optional[str] = Query(default=None),
    id: Optional[int] = Query(default=None, ge=1),
    week: Optional[int] = Query(default=None, ge=1, le=4),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
    max_chars: int = Query(default=8000, ge=500, le=50_000),
) -> Union[FormularioOut, list[IntegranteMatchOut]]:
    return service.get_formulario(
        member_id=id,
        nombre=nombre,
        week=week,
        month=month,
        year=year,
        max_chars=max_chars,
    )


@router.get(
    "/conclusiones",
    response_model=ConclusionOut,
    dependencies=[Depends(require_agent_key)],
)
def agent_conclusiones(
    type: Optional[Literal["monthly", "weekly"]] = Query(default=None),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
    week: Optional[int] = Query(default=None, ge=1, le=4),
) -> ConclusionOut:
    return service.get_conclusiones(
        report_type=type,
        month=month,
        year=year,
        week=week,
    )
