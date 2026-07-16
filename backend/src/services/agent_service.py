from datetime import datetime
import re
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pony.orm import db_session, desc

from src.claude_utils import extract_pdf_text
from src.models import ClaudeReport, Member, WeeklySubmissionPdf
from src.schemas.agent import (
    ConclusionOut,
    EquipoCumplimientoOut,
    FormularioIntegranteOut,
    FormularioOut,
    FormularioSemanaOut,
    IntegranteCumplimientoOut,
    IntegranteFichaOut,
    IntegranteMatchOut,
    PeriodoOut,
    RankingItemOut,
    RankingOut,
    SemanaFichaOut,
)
from src.storage import resolve_weekly_pdf_path

AR_TZ = ZoneInfo("America/Argentina/Buenos_Aires")
WEEKS = (1, 2, 3, 4)
SUMMARY_MAX_CHARS = 1500
RANKING_TOP_N = 3
DEFAULT_FORM_MAX_CHARS = 8000
PDF_EXTRACT_LIMIT = 200_000

_MULTI_NL_RE = re.compile(r"\n{3,}")
_MULTI_SPACE_RE = re.compile(r"[^\S\n]{2,}")


def resolve_period(month: int | None, year: int | None) -> tuple[int, int]:
    now = datetime.now(AR_TZ)
    return month or now.month, year or now.year


def _pct(received: int, expected: int) -> float:
    if expected <= 0:
        return 0.0
    return round((received / expected) * 100.0, 1)


def _clean_pdf_text(text: str) -> str:
    cleaned = text.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = _MULTI_SPACE_RE.sub(" ", cleaned)
    cleaned = _MULTI_NL_RE.sub("\n\n", cleaned)
    return cleaned.strip()


def _parse_pdf_extraction(raw: str, max_chars: int) -> tuple[str | None, bool, int, str | None]:
    """Returns (texto, truncado, chars, error_extraccion)."""
    value = (raw or "").strip()
    if not value:
        return None, False, 0, "PDF sin texto extraíble."
    if value.startswith("[PDF sin texto extraíble"):
        return None, False, 0, "PDF sin texto extraíble — puede ser escaneado o basado en imágenes."
    if value.startswith("[No se pudo leer el contenido del PDF"):
        return None, False, 0, value.strip("[]")

    cleaned = _clean_pdf_text(value)
    if not cleaned:
        return None, False, 0, "PDF sin texto útil tras la limpieza."

    truncado = len(cleaned) > max_chars
    if truncado:
        cleaned = cleaned[:max_chars].rstrip() + "…"
    return cleaned, truncado, len(cleaned), None


class AgentService:
    @staticmethod
    def _find_members(
        *,
        member_id: int | None,
        nombre: str | None,
    ) -> list[Member] | list[IntegranteMatchOut]:
        members = list(Member.select().order_by(Member.name))

        if member_id is not None:
            matches = [m for m in members if m.id == member_id]
            if not matches:
                raise HTTPException(
                    status_code=404,
                    detail=f"No se encontró integrante con id={member_id}.",
                )
            return matches

        query = (nombre or "").strip().lower()
        if not query:
            raise HTTPException(
                status_code=400,
                detail="Pasá ?nombre= o ?id= para buscar el integrante.",
            )
        matches = [m for m in members if query in m.name.lower()]
        if not matches:
            raise HTTPException(
                status_code=404,
                detail=f'No se encontró integrante con nombre que contenga "{nombre}".',
            )
        if len(matches) > 1:
            return [
                IntegranteMatchOut(id=m.id, nombre=m.name, rol=m.role)
                for m in matches
            ]
        return matches

    def get_equipo(self, month: int | None = None, year: int | None = None) -> EquipoCumplimientoOut:
        month, year = resolve_period(month, year)

        with db_session:
            members = list(Member.select().order_by(Member.name))
            pdfs = [
                pdf
                for pdf in list(WeeklySubmissionPdf.select())
                if pdf.month == month and pdf.year == year
            ]

            pdfs_by_member: dict[int, dict[int, WeeklySubmissionPdf]] = {}
            for pdf in pdfs:
                mid = pdf.member.id
                if mid not in pdfs_by_member:
                    pdfs_by_member[mid] = {}
                pdfs_by_member[mid][pdf.week_number] = pdf

            integrantes: list[IntegranteCumplimientoOut] = []
            week_counts = {w: 0 for w in WEEKS}

            for member in members:
                weeks_map = pdfs_by_member.get(member.id, {})
                entregadas = sorted(w for w in WEEKS if w in weeks_map)
                faltantes = [w for w in WEEKS if w not in weeks_map]
                for w in entregadas:
                    week_counts[w] += 1

                integrantes.append(
                    IntegranteCumplimientoOut(
                        id=member.id,
                        nombre=member.name,
                        rol=member.role,
                        semanas_entregadas=entregadas,
                        semanas_faltantes=faltantes,
                        cumplimiento_pct=_pct(len(entregadas), 4),
                        tiene_doc_rol=member.role_document is not None,
                    )
                )

            total = len(members)
            esperados = total * 4
            recibidos = sum(len(item.semanas_entregadas) for item in integrantes)

            sorted_by_pct = sorted(
                integrantes,
                key=lambda item: (-item.cumplimiento_pct, item.nombre.lower()),
            )
            mejores = [
                RankingItemOut(
                    id=item.id,
                    nombre=item.nombre,
                    rol=item.rol,
                    cumplimiento_pct=item.cumplimiento_pct,
                )
                for item in sorted_by_pct[:RANKING_TOP_N]
            ]
            peores = [
                RankingItemOut(
                    id=item.id,
                    nombre=item.nombre,
                    rol=item.rol,
                    cumplimiento_pct=item.cumplimiento_pct,
                )
                for item in sorted(
                    integrantes,
                    key=lambda item: (item.cumplimiento_pct, item.nombre.lower()),
                )[:RANKING_TOP_N]
            ]

            semana_mas_floja = None
            if total > 0:
                semana_mas_floja = min(WEEKS, key=lambda w: (week_counts[w], w))

            return EquipoCumplimientoOut(
                periodo=PeriodoOut(month=month, year=year),
                total_integrantes=total,
                pdfs_esperados=esperados,
                pdfs_recibidos=recibidos,
                cumplimiento_pct=_pct(recibidos, esperados),
                integrantes=integrantes,
                ranking=RankingOut(mejores=mejores, peores=peores),
                semana_mas_floja=semana_mas_floja,
            )

    def get_integrante(
        self,
        *,
        member_id: int | None = None,
        nombre: str | None = None,
        month: int | None = None,
        year: int | None = None,
    ) -> IntegranteFichaOut | list[IntegranteMatchOut]:
        month, year = resolve_period(month, year)

        with db_session:
            found = self._find_members(member_id=member_id, nombre=nombre)
            if found and isinstance(found[0], IntegranteMatchOut):
                return found  # type: ignore[return-value]

            member = found[0]  # type: ignore[index]
            pdfs = [
                pdf
                for pdf in list(WeeklySubmissionPdf.select())
                if pdf.member.id == member.id and pdf.month == month and pdf.year == year
            ]
            pdfs_by_week = {pdf.week_number: pdf for pdf in pdfs}

            semanas: list[SemanaFichaOut] = []
            entregadas = 0
            for week in WEEKS:
                pdf = pdfs_by_week.get(week)
                if pdf:
                    entregadas += 1
                    semanas.append(
                        SemanaFichaOut(
                            week=week,
                            entregado=True,
                            file_name=pdf.file_name,
                            uploaded_at=pdf.uploaded_at,
                        )
                    )
                else:
                    semanas.append(SemanaFichaOut(week=week, entregado=False))

            return IntegranteFichaOut(
                id=member.id,
                nombre=member.name,
                rol=member.role,
                tiene_doc_rol=member.role_document is not None,
                periodo=PeriodoOut(month=month, year=year),
                semanas=semanas,
                cumplimiento_pct=_pct(entregadas, 4),
            )

    def get_formulario(
        self,
        *,
        member_id: int | None = None,
        nombre: str | None = None,
        week: int | None = None,
        month: int | None = None,
        year: int | None = None,
        max_chars: int = DEFAULT_FORM_MAX_CHARS,
    ) -> FormularioOut | list[IntegranteMatchOut]:
        month, year = resolve_period(month, year)
        max_chars = max(500, min(int(max_chars), 50_000))

        with db_session:
            found = self._find_members(member_id=member_id, nombre=nombre)
            if found and isinstance(found[0], IntegranteMatchOut):
                return found  # type: ignore[return-value]

            member = found[0]  # type: ignore[index]
            member_snapshot = FormularioIntegranteOut(
                id=member.id,
                nombre=member.name,
                rol=member.role,
            )
            pdfs = [
                pdf
                for pdf in list(WeeklySubmissionPdf.select())
                if pdf.member.id == member.id and pdf.month == month and pdf.year == year
            ]
            pdfs_by_week = {pdf.week_number: pdf for pdf in pdfs}

            if week is not None:
                target_weeks = (week,)
            else:
                target_weeks = WEEKS

            formularios: list[FormularioSemanaOut] = []
            sin_entregar: list[int] = []

            for w in target_weeks:
                pdf = pdfs_by_week.get(w)
                if not pdf:
                    sin_entregar.append(w)
                    continue

                path = resolve_weekly_pdf_path(
                    member_id=member.id,
                    week_number=w,
                    month=month,
                    year=year,
                    file_url=pdf.file_url,
                )
                if path is None:
                    formularios.append(
                        FormularioSemanaOut(
                            week=w,
                            file_name=pdf.file_name,
                            uploaded_at=pdf.uploaded_at,
                            texto=None,
                            truncado=False,
                            chars=0,
                            error_extraccion="Archivo PDF no encontrado en el servidor.",
                        )
                    )
                    continue

                raw = extract_pdf_text(path, limit=PDF_EXTRACT_LIMIT)
                texto, truncado, chars, error = _parse_pdf_extraction(raw, max_chars)
                formularios.append(
                    FormularioSemanaOut(
                        week=w,
                        file_name=pdf.file_name,
                        uploaded_at=pdf.uploaded_at,
                        texto=texto,
                        truncado=truncado,
                        chars=chars,
                        error_extraccion=error,
                    )
                )

            if week is None:
                # Solo listar semanas sin entregar del mes completo cuando se pidieron todas.
                sin_entregar = [w for w in WEEKS if w not in pdfs_by_week]

            return FormularioOut(
                integrante=member_snapshot,
                periodo=PeriodoOut(month=month, year=year),
                formularios=formularios,
                semanas_sin_entregar=sin_entregar,
            )

    def get_conclusiones(
        self,
        *,
        report_type: str | None = None,
        month: int | None = None,
        year: int | None = None,
        week: int | None = None,
    ) -> ConclusionOut:
        with db_session:
            reports = list(ClaudeReport.select().order_by(desc(ClaudeReport.created_at)))

            if report_type:
                reports = [r for r in reports if r.report_type == report_type]
            if month is not None:
                reports = [r for r in reports if r.month == month]
            if year is not None:
                reports = [r for r in reports if r.year == year]
            if week is not None:
                reports = [r for r in reports if r.week_number == week]

            if not reports:
                return ConclusionOut(encontrado=False)

            report = reports[0]
            summary = (report.summary or "").strip()
            truncado = len(summary) > SUMMARY_MAX_CHARS
            if truncado:
                summary = summary[:SUMMARY_MAX_CHARS].rstrip() + "…"

            return ConclusionOut(
                encontrado=True,
                report_type=report.report_type,  # type: ignore[arg-type]
                titulo=report.title,
                summary=summary,
                periodo=PeriodoOut(
                    month=report.month,
                    year=report.year,
                    week=report.week_number,
                ),
                created_at=report.created_at,
                truncado=truncado,
            )
