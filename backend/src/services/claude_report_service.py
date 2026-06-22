from fastapi import HTTPException
from pony.orm import db_session, desc, flush

from src.claude_utils import strip_html, trim_text
from src.models import ClaudeReport
from src.schemas.claude_report import ClaudeReportCreate, ClaudeReportListItem, ClaudeReportOut

MONTH_NAMES = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
]


def _report_title(report_type: str, month: int, year: int, week_number: int | None) -> str:
    month_label = MONTH_NAMES[month - 1] if 1 <= month <= 12 else str(month)
    if report_type == "weekly" and week_number:
        return f"Reporte semanal · Semana {week_number} · {month_label} {year}"
    return f"Reporte mensual · {month_label} {year}"


def _html_summary(html: str, limit: int = 220) -> str:
    text = strip_html(html)
    if not text:
        return "Análisis del equipo"
    return trim_text(text, limit)


def _to_list_item(report: ClaudeReport) -> ClaudeReportListItem:
    return ClaudeReportListItem(
        id=report.id,
        report_type=report.report_type,
        week_number=report.week_number,
        month=report.month,
        year=report.year,
        title=report.title,
        summary=report.summary,
        model=report.model,
        cost_usd=float(report.cost_usd or 0.0),
        created_at=report.created_at,
    )


def _to_out(report: ClaudeReport) -> ClaudeReportOut:
    return ClaudeReportOut(
        id=report.id,
        report_type=report.report_type,
        week_number=report.week_number,
        month=report.month,
        year=report.year,
        title=report.title,
        summary=report.summary,
        html_content=report.html_content,
        model=report.model,
        input_tokens=int(report.input_tokens or 0),
        output_tokens=int(report.output_tokens or 0),
        cost_usd=float(report.cost_usd or 0.0),
        created_at=report.created_at,
    )


class ClaudeReportServices:
    def list_reports(self) -> list[ClaudeReportListItem]:
        with db_session:
            reports = list(ClaudeReport.select().order_by(desc(ClaudeReport.created_at)))
            return [_to_list_item(r) for r in reports]

    def get_report(self, report_id: int) -> ClaudeReportOut:
        with db_session:
            report = ClaudeReport.get(id=report_id)
            if not report:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")
            return _to_out(report)

    def create_report(self, data: ClaudeReportCreate) -> ClaudeReportOut:
        if data.report_type == "weekly" and not data.week_number:
            raise HTTPException(
                status_code=400,
                detail="week_number es obligatorio para reportes semanales.",
            )

        title = _report_title(data.report_type, data.month, data.year, data.week_number)
        summary = _html_summary(data.html_content)

        with db_session:
            report = ClaudeReport(
                report_type=data.report_type,
                week_number=data.week_number if data.report_type == "weekly" else None,
                month=data.month,
                year=data.year,
                title=title,
                summary=summary,
                html_content=data.html_content,
                model=data.model,
                input_tokens=max(0, int(data.input_tokens)),
                output_tokens=max(0, int(data.output_tokens)),
                cost_usd=max(0.0, float(data.cost_usd)),
            )
            flush()
            return _to_out(report)

    def delete_report(self, report_id: int) -> None:
        with db_session:
            report = ClaudeReport.get(id=report_id)
            if not report:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")
            report.delete()
