from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


class PeriodoOut(BaseModel):
    month: int
    year: int
    week: Optional[int] = None


class IntegranteCumplimientoOut(BaseModel):
    id: int
    nombre: str
    rol: str
    semanas_entregadas: list[int]
    semanas_faltantes: list[int]
    cumplimiento_pct: float
    tiene_doc_rol: bool


class RankingItemOut(BaseModel):
    id: int
    nombre: str
    rol: str
    cumplimiento_pct: float


class RankingOut(BaseModel):
    mejores: list[RankingItemOut]
    peores: list[RankingItemOut]


class EquipoCumplimientoOut(BaseModel):
    periodo: PeriodoOut
    total_integrantes: int
    pdfs_esperados: int
    pdfs_recibidos: int
    cumplimiento_pct: float
    integrantes: list[IntegranteCumplimientoOut]
    ranking: RankingOut
    semana_mas_floja: Optional[int] = None


class IntegranteMatchOut(BaseModel):
    id: int
    nombre: str
    rol: str


class SemanaFichaOut(BaseModel):
    week: int
    entregado: bool
    file_name: Optional[str] = None
    uploaded_at: Optional[datetime] = None


class IntegranteFichaOut(BaseModel):
    id: int
    nombre: str
    rol: str
    tiene_doc_rol: bool
    periodo: PeriodoOut
    semanas: list[SemanaFichaOut]
    cumplimiento_pct: float


class ConclusionOut(BaseModel):
    encontrado: bool
    report_type: Optional[Literal["weekly", "monthly"]] = None
    titulo: Optional[str] = None
    summary: Optional[str] = None
    periodo: Optional[PeriodoOut] = None
    created_at: Optional[datetime] = None
    truncado: bool = False


class FormularioIntegranteOut(BaseModel):
    id: int
    nombre: str
    rol: str


class FormularioSemanaOut(BaseModel):
    week: int
    file_name: str
    uploaded_at: datetime
    texto: Optional[str] = None
    truncado: bool = False
    chars: int = 0
    error_extraccion: Optional[str] = None


class FormularioOut(BaseModel):
    integrante: FormularioIntegranteOut
    periodo: PeriodoOut
    formularios: list[FormularioSemanaOut]
    semanas_sin_entregar: list[int]
