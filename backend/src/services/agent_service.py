from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pony.orm import db_session, desc

from src.models import ClaudeReport, Member, WeeklySubmissionPdf
from src.schemas.agent import (
    ConclusionOut,
    EquipoCumplimientoOut,
    IntegranteCumplimientoOut,
    IntegranteFichaOut,
    IntegranteMatchOut,
    PeriodoOut,
    RankingItemOut,
    RankingOut,
    SemanaFichaOut,
)

AR_TZ = ZoneInfo("America/Argentina/Buenos_Aires")
WEEKS = (1, 2, 3, 4)
SUMMARY_MAX_CHARS = 1500
RANKING_TOP_N = 3


def resolve_period(month: int | None, year: int | None) -> tuple[int, int]:
    now = datetime.now(AR_TZ)
    return month or now.month, year or now.year


def _pct(received: int, expected: int) -> float:
    if expected <= 0:
        return 0.0
    return round((received / expected) * 100.0, 1)


class AgentService:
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
            members = list(Member.select().order_by(Member.name))

            if member_id is not None:
                matches = [m for m in members if m.id == member_id]
                if not matches:
                    raise HTTPException(
                        status_code=404,
                        detail=f"No se encontró integrante con id={member_id}.",
                    )
            else:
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

            member = matches[0]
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
