import json
from calendar import monthrange
from collections.abc import AsyncIterator
from datetime import datetime
from pathlib import Path
from typing import Any

from anthropic import (
    APIConnectionError,
    APIError,
    APIStatusError,
    APITimeoutError,
    AsyncAnthropic,
    RateLimitError,
)
from fastapi import HTTPException
from pony.orm import db_session

from src.claude_utils import (
    anthropic_sdk_nonstreaming_output_cap,
    clamp_max_tokens_for_api,
    clamp_max_tokens_streaming,
    dumps_ndjson,
    estimate_cost_usd,
    extract_message_text,
    extract_pdf_text,
    read_setting,
    strip_html,
    trim_text,
)
from src.models import (
    AppSetting,
    ClaudeAreaSystemPrompt,
    ClaudeBalanceConfig,
    ClaudeUsageEvent,
    Daily,
    Member,
    WeeklySubmissionPdf,
)
from src.storage import ensure_role_documents_dir, resolve_weekly_pdf_path
from src.schemas.claude import (
    ClaudeAreaPromptItem,
    ClaudeAreaPromptsResponse,
    ClaudeAreaPromptsUpdateRequest,
    ClaudeBalanceResponse,
    ClaudeBalanceUpdateRequest,
    ClaudeContextRequest,
    ClaudeDailyCostPoint,
    ClaudeGenerationResponse,
    ClaudeMemberQueryRequest,
    ClaudePromptPresetItem,
    ClaudePromptPresetsResponse,
    ClaudePromptPresetsUpdateRequest,
    ClaudeStatsResponse,
    ClaudeTeamQueryRequest,
    ClaudeTestRequest,
)
from src.services.settings_service import get_effective_claude_api_key
from src.services.weekly_submission_pdf_service import WeeklySubmissionPdfService

MODEL_FALLBACKS = ["claude-opus-4-6", "claude-opus-4-5", "claude-sonnet-4-20250514"]

USER_PROMPT_SETTING_PREFIX = "claude_user_prompt_"

MEMBER_PDF_CHAR_LIMIT = 12_000
TEAM_WEEKLY_PDF_CHAR_LIMIT = 8_000
TEAM_MONTHLY_PDF_CHAR_LIMIT = 4_000
ROLE_DOC_CHAR_LIMIT = 8_000

DEFAULT_USER_PROMPTS: dict[str, str] = {
    "integrante": (
        "Generá un dashboard HTML completo con el análisis de este integrante "
        "(PDFs semanales del mes, bloqueos y próximos pasos). "
        "Respondé solo con HTML puro, sin texto previo, sin markdown, sin explicaciones. "
        "El HTML debe empezar directamente con <style> o <div>."
    ),
    "equipo": (
        "Generá un dashboard HTML operativo Backbone · ATV BIZ (Poppins, fondo #0a0a0a, acento #ff0033). "
        "Estructura: cabecera, 4 KPIs, grilla de integrantes (una línea de estado por persona, sin listas "
        "largas), alertas con badge CRÍTICO/ALTO/INFO. Tono de reporte interno para CEO: directo, sin relleno. "
        "PROHIBIDO: emojis, íconos unicode, viñetas dentro de tarjetas, animaciones CSS, texto genérico de IA. "
        "Solo HTML puro con clases atv-*."
    ),
}

CLAUDE_AREAS = ("integrante", "equipo")

HTML_OUTPUT_SYSTEM_SUFFIX = """
FORMATO DE SALIDA OBLIGATORIO:
Respondé ÚNICAMENTE con HTML puro, listo para renderizar.
NO uses markdown. NO uses texto plano. NO uses backticks ni ```html.
El output debe empezar directamente con <style> o <div>.
Nunca incluyas explicaciones antes o después del HTML.
""".strip()

QUERY_FORMAT_SUFFIX = (
    "\n\nGenerá un dashboard HTML completo. Respondé solo con HTML puro, sin texto previo, "
    "sin markdown, sin explicaciones. El HTML debe empezar directamente con <style> o <div>."
)

TEAM_QUERY_FORMAT_SUFFIX = (
    "\n\nDashboard HTML Backbone · ATV BIZ (Poppins, #0a0a0a, clases atv-brand, atv-title, atv-kpis, "
    "atv-kpi, atv-team, atv-member, atv-alerts, atv-alert, badge-critico, badge-alto, badge-info, "
    "status-operando, status-atencion, status-critico). "
    "REGLAS: sin emojis ni símbolos decorativos; sin animaciones ni transiciones CSS; sin párrafos "
    "motivacionales; cada tarjeta de integrante con máximo 12 palabras de detalle; alertas en una línea "
    "cada una. Solo HTML puro, sin markdown."
)

CREDIT_BALANCE_DETAIL = (
    "Saldo insuficiente en Anthropic. Cargá créditos en Plans & Billing "
    "o actualizá la API key en Configuración."
)


def _anthropic_error_text(exc: BaseException) -> str:
    return (getattr(exc, "message", None) or str(exc) or "").strip()


def _is_credit_balance_error(exc: BaseException) -> bool:
    msg = _anthropic_error_text(exc).lower()
    return any(
        token in msg
        for token in (
            "credit balance is too low",
            "too low to access the anthropic api",
            "purchase credits",
            "plans & billing",
            "insufficient credits",
            "insufficient balance",
        )
    )


def _http_exception_from_anthropic(exc: BaseException) -> HTTPException:
    if _is_credit_balance_error(exc):
        return HTTPException(status_code=402, detail=CREDIT_BALANCE_DETAIL)
    if isinstance(exc, RateLimitError):
        return HTTPException(status_code=429, detail="Límite de Anthropic; reintentá más tarde.")
    if isinstance(exc, (APIConnectionError, APITimeoutError)):
        return HTTPException(
            status_code=502,
            detail="No se pudo conectar con Anthropic o expiró el tiempo de espera.",
        )
    if isinstance(exc, APIStatusError):
        return HTTPException(
            status_code=getattr(exc, "status_code", None) or 502,
            detail=_anthropic_error_text(exc) or "Error de Anthropic.",
        )
    if isinstance(exc, APIError):
        return HTTPException(status_code=502, detail=_anthropic_error_text(exc) or "Error al llamar a Anthropic.")
    return HTTPException(status_code=502, detail=_anthropic_error_text(exc) or "Error al llamar a Anthropic.")


class ClaudeServices:
    def __init__(self) -> None:
        self._default_model: str = read_setting("ANTHROPIC_MODEL", default="claude-opus-4-7")
        self._pdf_service = WeeklySubmissionPdfService()

    def _get_client(self) -> AsyncAnthropic:
        api_key, _ = get_effective_claude_api_key()
        if not api_key:
            raise HTTPException(
                status_code=503,
                detail="No hay API key de Anthropic. Configurala en Ajustes o ANTHROPIC_API_KEY.",
            )
        return AsyncAnthropic(api_key=api_key)

    def _record_usage(self, *, model: str, input_tokens: int, output_tokens: int, cost_usd: float) -> None:
        with db_session:
            ClaudeUsageEvent(
                model=model,
                input_tokens=max(0, int(input_tokens)),
                output_tokens=max(0, int(output_tokens)),
                cost_usd=max(0.0, float(cost_usd)),
            )

    def _total_spent_usd(self) -> float:
        with db_session:
            return float(sum(float(ev.cost_usd or 0.0) for ev in list(ClaudeUsageEvent.select())))

    async def _messages_create(
        self,
        *,
        user_message: str,
        system: str | None,
        model: str | None,
        max_tokens: int,
    ) -> tuple[Any, str]:
        client = self._get_client()
        resolved = (model or self._default_model).strip()
        candidates = [resolved, *[m for m in MODEL_FALLBACKS if m != resolved]]
        budget = clamp_max_tokens_for_api(max_tokens, user_message, system)
        message = None
        used_model = resolved

        for idx, candidate in enumerate(candidates):
            capped = min(budget, anthropic_sdk_nonstreaming_output_cap(candidate))
            kwargs: dict[str, Any] = {
                "model": candidate,
                "max_tokens": capped,
                "messages": [{"role": "user", "content": user_message}],
            }
            if system:
                kwargs["system"] = system
            try:
                message = await client.messages.create(**kwargs)
                used_model = candidate
                break
            except APIStatusError as e:
                not_found = (getattr(e, "status_code", None) == 404) and (
                    "model" in _anthropic_error_text(e).lower()
                )
                if not_found and idx < len(candidates) - 1:
                    continue
                raise _http_exception_from_anthropic(e) from e
            except (RateLimitError, APIConnectionError, APITimeoutError, APIError) as e:
                raise _http_exception_from_anthropic(e) from e

        if message is None:
            raise HTTPException(status_code=502, detail="No se pudo obtener respuesta de Anthropic.")
        return message, used_model

    @staticmethod
    def _extract_output_text(message: Any) -> str:
        return extract_message_text(message).strip()

    @classmethod
    def _append_html_output_rules(cls, system: str) -> str:
        base = (system or "").strip()
        if "FORMATO DE SALIDA OBLIGATORIO" in base:
            return base
        return f"{base}\n\n{HTML_OUTPUT_SYSTEM_SUFFIX}"

    def _finalize_response(self, message: Any, used_model: str) -> ClaudeGenerationResponse:
        text = self._extract_output_text(message)
        usage = getattr(message, "usage", None)
        input_tokens = int(getattr(usage, "input_tokens", 0) or 0) if usage else 0
        output_tokens = int(getattr(usage, "output_tokens", 0) or 0) if usage else 0
        cost = estimate_cost_usd(used_model, input_tokens, output_tokens)
        self._record_usage(
            model=used_model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cost_usd=cost,
        )
        return ClaudeGenerationResponse(
            text=text,
            model=used_model,
            stop_reason=getattr(message, "stop_reason", None),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cost_usd=cost,
        )

    async def send_prompt(
        self,
        *,
        user_message: str,
        system: str | None = None,
        model: str | None = None,
        max_tokens: int = 21_333,
    ) -> ClaudeGenerationResponse:
        message, used_model = await self._messages_create(
            user_message=user_message,
            system=system,
            model=model,
            max_tokens=max_tokens,
        )
        return self._finalize_response(message, used_model)

    async def test_prompt(self, body: ClaudeTestRequest) -> ClaudeGenerationResponse:
        return await self.send_prompt(
            user_message=body.prompt,
            system=body.system,
            model=body.model,
            max_tokens=body.max_tokens,
        )

    async def member_summary(self, body: ClaudeContextRequest) -> ClaudeGenerationResponse:
        system = (
            "Sos analista del equipo ATV Backbone. Respondé en español con viñetas breves. "
            "Resumí el contexto del integrante sin inventar datos."
        )
        user = f"Generá un resumen ejecutivo del siguiente contexto:\n\n{body.context.strip()}"
        return await self.send_prompt(user_message=user, system=system)

    async def member_insights(self, body: ClaudeContextRequest) -> ClaudeGenerationResponse:
        system = (
            "Sos analista operativo de ATV Backbone. Respondé en español: riesgos, "
            "bloqueos y próximo paso concreto."
        )
        user = f"Analizá el contexto y devolvé insights accionables:\n\n{body.context.strip()}"
        return await self.send_prompt(user_message=user, system=system)

    def _read_file_text(self, path: Path, file_name: str, *, char_limit: int) -> str:
        if not path.is_file():
            return f"Archivo no encontrado en disco: {file_name}"
        if path.suffix.lower() == ".pdf":
            return extract_pdf_text(path, char_limit)
        try:
            raw = path.read_text(encoding="utf-8", errors="replace")
            return trim_text(strip_html(raw), char_limit)
        except OSError:
            return f"No se pudo leer el documento: {file_name}"

    def _read_role_doc_text(self, file_url: str, file_name: str) -> str:
        prefix = "/api/files/role-documents/"
        if not file_url.startswith(prefix):
            return f"Documento: {file_name}"
        path = ensure_role_documents_dir() / file_url.removeprefix(prefix)
        return self._read_file_text(path, file_name, char_limit=ROLE_DOC_CHAR_LIMIT)

    def _read_weekly_pdf_text(self, pdf: WeeklySubmissionPdf, *, char_limit: int) -> str:
        path = resolve_weekly_pdf_path(
            member_id=pdf.member.id,
            week_number=pdf.week_number,
            month=pdf.month,
            year=pdf.year,
            file_url=pdf.file_url,
        )
        if path is None:
            return (
                f"PDF registrado en el sistema ({pdf.file_name}) pero el archivo no está "
                f"disponible en el servidor."
            )
        return self._read_file_text(path, pdf.file_name, char_limit=char_limit)

    def _pdfs_for_member(self, member_id: int, month: int, year: int) -> list[WeeklySubmissionPdf]:
        return [
            pdf
            for pdf in list(WeeklySubmissionPdf.select())
            if pdf.member.id == member_id and pdf.month == month and pdf.year == year
        ]

    def _resolve_period(self, month: int | None, year: int | None) -> tuple[int, int]:
        now = datetime.utcnow()
        return month or now.month, year or now.year

    def _compose_member_context(self, body: ClaudeMemberQueryRequest) -> tuple[str, str]:
        month, year = self._resolve_period(body.month, body.year)
        self._pdf_service.sync_file_urls_for_month(month, year)

        with db_session:
            member = Member.get(id=body.member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Integrante no encontrado.")

            lines = [
                "# Integrante",
                f"- Nombre: {member.name}",
                f"- Rol: {member.role}",
            ]

            if body.include_submissions:
                pdfs = self._pdfs_for_member(member.id, month, year)
                pdfs.sort(key=lambda pdf: pdf.week_number)
                lines.append(f"\n## PDFs semanales ({month}/{year})")
                if not pdfs:
                    lines.append("Sin PDFs subidos este mes.")
                else:
                    for pdf in pdfs:
                        uploaded = pdf.uploaded_at.strftime("%Y-%m-%d")
                        lines.append(f"\n### Semana {pdf.week_number} · {pdf.file_name} ({uploaded})")
                        lines.append(
                            self._read_weekly_pdf_text(
                                pdf,
                                char_limit=MEMBER_PDF_CHAR_LIMIT,
                            )
                        )

            if body.include_role_doc and member.role_document:
                lines.append("\n## Documento de rol")
                doc = member.role_document
                lines.append(self._read_role_doc_text(doc.file_url, doc.file_name))

            if body.include_dailys:
                dailys = [d for d in list(Daily.select()) if d.member.id == member.id][-10:]
                lines.append("\n## Dailys recientes")
                if not dailys:
                    lines.append("Sin dailys cargados.")
                else:
                    for d in reversed(dailys):
                        lines.append(f"- {d.date.date()}: {trim_text(d.content, 800)}")

        system = self._resolve_system_instruction(body.area, body.system_instruction)
        user_message = (
            f"Pregunta del usuario:\n{body.prompt.strip()}\n\n"
            f"Contexto:\n\n{chr(10).join(lines)}"
            f"{QUERY_FORMAT_SUFFIX}"
        )
        return user_message, system

    async def member_query(self, body: ClaudeMemberQueryRequest) -> ClaudeGenerationResponse:
        user_message, system = self._compose_member_context(body)
        return await self.send_prompt(
            user_message=user_message,
            system=system,
            max_tokens=body.max_tokens,
        )

    def _compose_team_context(self, body: ClaudeTeamQueryRequest) -> tuple[str, str]:
        if body.report_type == "weekly" and not body.week_number:
            raise HTTPException(
                status_code=400,
                detail="Seleccioná la semana (1 a 4) para un reporte semanal.",
            )

        month, year = self._resolve_period(body.month, body.year)
        self._pdf_service.sync_file_urls_for_month(month, year)
        weekly = body.report_type == "weekly" and body.week_number
        scope_suffix = (
            f" · semana {body.week_number} (reporte semanal)"
            if weekly
            else " · reporte mensual (mes completo)"
        )

        with db_session:
            members = list(Member.select().order_by(Member.name))
            lines = [
                f"# Equipo ATV Backbone — {month}/{year}{scope_suffix}",
                f"Integrantes: {len(members)}",
            ]

            inventory: list[str] = []
            for member in members:
                pdfs = self._pdfs_for_member(member.id, month, year)
                if weekly:
                    pdfs = [pdf for pdf in pdfs if pdf.week_number == body.week_number]
                if pdfs:
                    weeks = ", ".join(str(pdf.week_number) for pdf in sorted(pdfs, key=lambda p: p.week_number))
                    inventory.append(f"- {member.name}: semanas {weeks}")
                else:
                    inventory.append(f"- {member.name}: sin PDFs")
            lines.append("\n## Inventario de PDFs del período")
            lines.extend(inventory or ["Sin PDFs registrados."])

            for member in members:
                lines.append(f"\n## {member.name} · {member.role}")
                if not body.include_submissions:
                    continue
                pdfs = self._pdfs_for_member(member.id, month, year)
                if weekly:
                    pdfs = [pdf for pdf in pdfs if pdf.week_number == body.week_number]
                pdfs.sort(key=lambda pdf: pdf.week_number)
                if not pdfs:
                    if weekly:
                        lines.append(f"- Sin PDF en la semana {body.week_number}.")
                    else:
                        lines.append("- Sin PDFs este mes.")
                    continue
                pdf_char_limit = (
                    TEAM_WEEKLY_PDF_CHAR_LIMIT if weekly else TEAM_MONTHLY_PDF_CHAR_LIMIT
                )
                for pdf in pdfs:
                    uploaded = pdf.uploaded_at.strftime("%Y-%m-%d")
                    lines.append(f"\n### Semana {pdf.week_number} · {pdf.file_name} ({uploaded})")
                    lines.append(
                        self._read_weekly_pdf_text(
                            pdf,
                            char_limit=pdf_char_limit,
                        )
                    )

                if body.include_role_docs and member.role_document:
                    doc = member.role_document
                    lines.append("\n### Doc de rol (extracto)")
                    lines.append(self._read_role_doc_text(doc.file_url, doc.file_name))

        system = self._resolve_system_instruction(body.area, body.system_instruction)
        if weekly:
            scope_note = (
                f"\n\nAlcance: analizá únicamente la semana {body.week_number} "
                f"de {month}/{year}. Usá el inventario de PDFs y el texto extraído "
                "de cada formulario; no asumas datos faltantes si el PDF está listado."
            )
        else:
            scope_note = (
                f"\n\nAlcance: reporte mensual de {month}/{year}. "
                "Usá el inventario de PDFs y el texto extraído de cada formulario; "
                "no asumas formularios faltantes si el PDF está listado en el inventario."
            )
        user_message = (
            f"Pregunta del usuario:\n{body.prompt.strip()}{scope_note}\n\n"
            f"Contexto del equipo:\n\n{chr(10).join(lines)}"
            f"{TEAM_QUERY_FORMAT_SUFFIX}"
        )
        return user_message, system

    async def team_query(self, body: ClaudeTeamQueryRequest) -> ClaudeGenerationResponse:
        user_message, system = self._compose_team_context(body)
        return await self.send_prompt(
            user_message=user_message,
            system=system,
            max_tokens=body.max_tokens,
        )

    async def _iter_stream_ndjson(
        self,
        *,
        user_message: str,
        system: str,
        max_tokens: int,
    ) -> AsyncIterator[str]:
        # En streaming no levantamos HTTPException: el response ya arrancó con 200
        # y el browser lo ve como network error. Emitimos un evento NDJSON `error`.
        try:
            client = self._get_client()
        except HTTPException as e:
            detail = e.detail if isinstance(e.detail, str) else str(e.detail)
            yield dumps_ndjson({"type": "error", "detail": detail})
            return

        resolved = self._default_model.strip()
        candidates = [resolved, *[m for m in MODEL_FALLBACKS if m != resolved]]
        max_t = clamp_max_tokens_streaming(max_tokens, user_message, system)
        final_msg = None
        used_model = resolved

        for idx, candidate in enumerate(candidates):
            try:
                async with client.messages.stream(
                    model=candidate,
                    max_tokens=max_t,
                    messages=[{"role": "user", "content": user_message}],
                    system=system,
                ) as stream:
                    async for text in stream.text_stream:
                        yield dumps_ndjson({"type": "delta", "text": text})
                    final_msg = await stream.get_final_message()
                used_model = candidate
                break
            except APIStatusError as e:
                not_found = (getattr(e, "status_code", None) == 404) and (
                    "model" in _anthropic_error_text(e).lower()
                )
                if not_found and idx < len(candidates) - 1:
                    continue
                http_exc = _http_exception_from_anthropic(e)
                detail = http_exc.detail if isinstance(http_exc.detail, str) else str(http_exc.detail)
                yield dumps_ndjson({"type": "error", "detail": detail})
                return
            except (RateLimitError, APIConnectionError, APITimeoutError, APIError) as e:
                http_exc = _http_exception_from_anthropic(e)
                detail = http_exc.detail if isinstance(http_exc.detail, str) else str(http_exc.detail)
                yield dumps_ndjson({"type": "error", "detail": detail})
                return
            except Exception as e:
                yield dumps_ndjson(
                    {
                        "type": "error",
                        "detail": _anthropic_error_text(e) or "Error inesperado al generar con Claude.",
                    }
                )
                return

        if final_msg is None:
            yield dumps_ndjson({"type": "error", "detail": "No se pudo obtener respuesta de Anthropic."})
            return

        text = self._extract_output_text(final_msg)
        usage = getattr(final_msg, "usage", None)
        input_tokens = int(getattr(usage, "input_tokens", 0) or 0) if usage else 0
        output_tokens = int(getattr(usage, "output_tokens", 0) or 0) if usage else 0
        cost = estimate_cost_usd(used_model, input_tokens, output_tokens)
        self._record_usage(
            model=used_model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cost_usd=cost,
        )
        yield dumps_ndjson(
            {
                "type": "done",
                "text": text,
                "model": used_model,
                "stop_reason": getattr(final_msg, "stop_reason", None),
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "cost_usd": cost,
            }
        )

    async def iter_member_query_ndjson(self, body: ClaudeMemberQueryRequest) -> AsyncIterator[str]:
        try:
            user_message, system = self._compose_member_context(body)
        except HTTPException as e:
            detail = e.detail if isinstance(e.detail, str) else str(e.detail)
            yield dumps_ndjson({"type": "error", "detail": detail})
            return
        except Exception as e:
            yield dumps_ndjson(
                {"type": "error", "detail": str(e) or "Error al armar el contexto del integrante."}
            )
            return
        async for line in self._iter_stream_ndjson(
            user_message=user_message,
            system=system,
            max_tokens=body.max_tokens,
        ):
            yield line

    async def iter_team_query_ndjson(self, body: ClaudeTeamQueryRequest) -> AsyncIterator[str]:
        try:
            user_message, system = self._compose_team_context(body)
        except HTTPException as e:
            detail = e.detail if isinstance(e.detail, str) else str(e.detail)
            yield dumps_ndjson({"type": "error", "detail": detail})
            return
        except Exception as e:
            yield dumps_ndjson(
                {"type": "error", "detail": str(e) or "Error al armar el contexto del equipo."}
            )
            return
        async for line in self._iter_stream_ndjson(
            user_message=user_message,
            system=system,
            max_tokens=body.max_tokens,
        ):
            yield line

    _SYSTEM_BASE = (
        "Sos un asistente de ATV Backbone (PDFs semanales de formularios, roles y operaciones del equipo). "
        "Respondé siempre en español. No inventes datos fuera del contexto provisto. "
        "Diseñá dashboards HTML oscuros Backbone · ATV BIZ: Poppins, fondo #0a0a0a, acentos #ff0033, "
        "tarjetas #111, KPIs y badges de severidad."
    )

    _SYSTEM_AREA = {
        "integrante": (
            "Enfocá el análisis en un solo integrante: cumplimiento semanal según sus PDFs, "
            "bloqueos y próximos pasos concretos para esa persona."
        ),
        "equipo": (
            "Enfocá el análisis del equipo completo: patrones entre integrantes, riesgos cruzados "
            "y prioridades para Juan / liderazgo."
        ),
    }

    @classmethod
    def _default_instruction(cls, area: str) -> str:
        key = area if area in cls._SYSTEM_AREA else "integrante"
        return f"{cls._SYSTEM_BASE} {cls._SYSTEM_AREA[key]}".strip()

    def _normalize_area(self, area: str) -> str:
        key = (area or "integrante").strip().lower()
        if key not in self._SYSTEM_AREA:
            return "integrante"
        return key

    def _raw_system_instruction(self, area: str) -> str:
        key = self._normalize_area(area)
        with db_session:
            row = ClaudeAreaSystemPrompt.get(area=key)
            if row and (row.instruction or "").strip():
                return row.instruction.strip()
        return self._default_instruction(key)

    def get_query_system_instruction(self, area: str = "integrante") -> str:
        return self._resolve_system_instruction(self._normalize_area(area), None)

    def _resolve_system_instruction(self, area: str, override: str | None) -> str:
        if override and override.strip():
            base = override.strip()
        else:
            key = self._normalize_area(area)
            with db_session:
                row = ClaudeAreaSystemPrompt.get(area=key)
                if row and (row.instruction or "").strip():
                    base = row.instruction.strip()
                else:
                    base = self._default_instruction(key)
        return self._append_html_output_rules(base)

    def get_user_prompt(self, area: str) -> str:
        key = self._normalize_area(area)
        setting_key = f"{USER_PROMPT_SETTING_PREFIX}{key}"
        with db_session:
            row = AppSetting.get(key=setting_key)
            if row and (row.value or "").strip():
                return row.value.strip()
        return DEFAULT_USER_PROMPTS.get(key, DEFAULT_USER_PROMPTS["integrante"])

    def _set_user_prompt(self, area: str, text: str) -> None:
        key = self._normalize_area(area)
        setting_key = f"{USER_PROMPT_SETTING_PREFIX}{key}"
        with db_session:
            row = AppSetting.get(key=setting_key)
            if row:
                row.value = text
                row.updated_at = datetime.utcnow()
            else:
                AppSetting(key=setting_key, value=text)

    def list_prompt_presets(self) -> ClaudePromptPresetsResponse:
        items = [
            ClaudePromptPresetItem(
                area=area,  # type: ignore[arg-type]
                system_instruction=self._raw_system_instruction(area),
                user_prompt=self.get_user_prompt(area),
            )
            for area in CLAUDE_AREAS
        ]
        return ClaudePromptPresetsResponse(items=items)

    def update_prompt_presets(self, body: ClaudePromptPresetsUpdateRequest) -> ClaudePromptPresetsResponse:
        allowed = set(CLAUDE_AREAS)
        with db_session:
            for item in body.items:
                if item.area not in allowed:
                    raise HTTPException(status_code=400, detail=f"Área no válida: {item.area}")
                area = self._normalize_area(item.area)
                system_text = item.system_instruction.strip()
                user_text = item.user_prompt.strip()
                row = ClaudeAreaSystemPrompt.get(area=area)
                if row:
                    row.instruction = system_text
                    row.updated_at = datetime.utcnow()
                else:
                    ClaudeAreaSystemPrompt(area=area, instruction=system_text)
                setting_key = f"{USER_PROMPT_SETTING_PREFIX}{area}"
                setting_row = AppSetting.get(key=setting_key)
                if setting_row:
                    setting_row.value = user_text
                    setting_row.updated_at = datetime.utcnow()
                else:
                    AppSetting(key=setting_key, value=user_text)
        return self.list_prompt_presets()

    def list_area_prompts(self) -> ClaudeAreaPromptsResponse:
        order = ("integrante", "equipo")
        items = [
            ClaudeAreaPromptItem(area=a, instruction=self._raw_system_instruction(a))
            for a in order
        ]
        return ClaudeAreaPromptsResponse(items=items)

    def update_area_prompts(self, body: ClaudeAreaPromptsUpdateRequest) -> ClaudeAreaPromptsResponse:
        allowed = set(self._SYSTEM_AREA.keys())
        with db_session:
            for item in body.items:
                if item.area not in allowed:
                    raise HTTPException(status_code=400, detail=f"Área no válida: {item.area}")
                text = item.instruction.strip()
                row = ClaudeAreaSystemPrompt.get(area=item.area)
                if row:
                    row.instruction = text
                    row.updated_at = datetime.utcnow()
                else:
                    ClaudeAreaSystemPrompt(area=item.area, instruction=text)
        return self.list_area_prompts()

    def get_stats(self, days: int = 14) -> ClaudeStatsResponse:
        _ = days
        now = datetime.utcnow()
        month_start = datetime(now.year, now.month, 1)
        with db_session:
            month_events = [
                ev for ev in list(ClaudeUsageEvent.select()) if ev.created_at >= month_start
            ]

        month_spent = float(sum(float(ev.cost_usd or 0.0) for ev in month_events))
        month_in = int(sum(int(ev.input_tokens or 0) for ev in month_events))
        month_out = int(sum(int(ev.output_tokens or 0) for ev in month_events))

        day_cost: dict[str, float] = {}
        day_in: dict[str, int] = {}
        day_out: dict[str, int] = {}
        for ev in month_events:
            key = ev.created_at.strftime("%Y-%m-%d")
            day_cost[key] = day_cost.get(key, 0.0) + float(ev.cost_usd or 0.0)
            day_in[key] = day_in.get(key, 0) + int(ev.input_tokens or 0)
            day_out[key] = day_out.get(key, 0) + int(ev.output_tokens or 0)

        points: list[ClaudeDailyCostPoint] = []
        last_day = monthrange(now.year, now.month)[1]
        for day in range(1, last_day + 1):
            d = datetime(now.year, now.month, day).date()
            key = d.strftime("%Y-%m-%d")
            points.append(
                ClaudeDailyCostPoint(
                    date_key=key,
                    label=d.strftime("%d-%b").lower(),
                    cost_usd=float(day_cost.get(key, 0.0)),
                    input_tokens=int(day_in.get(key, 0)),
                    output_tokens=int(day_out.get(key, 0)),
                    total_tokens=int(day_in.get(key, 0) + day_out.get(key, 0)),
                )
            )

        return ClaudeStatsResponse(
            month_spent_usd=month_spent,
            month_input_tokens=month_in,
            month_output_tokens=month_out,
            daily_series=points,
        )

    def get_balance(self) -> ClaudeBalanceResponse:
        total_spent = self._total_spent_usd()
        with db_session:
            cfg = ClaudeBalanceConfig.select().first()
            if cfg is None:
                cfg = ClaudeBalanceConfig(balance_usd=5.0, baseline_spent_usd=0.0)
            spent_since = max(0.0, total_spent - float(cfg.baseline_spent_usd or 0.0))
            remaining = max(0.0, float(cfg.balance_usd) - spent_since)
            return ClaudeBalanceResponse(
                balance_usd=float(cfg.balance_usd),
                baseline_spent_usd=float(cfg.baseline_spent_usd or 0.0),
                spent_since_reset_usd=spent_since,
                remaining_usd=remaining,
            )

    def reset_balance(self, body: ClaudeBalanceUpdateRequest) -> ClaudeBalanceResponse:
        total_spent = self._total_spent_usd()
        with db_session:
            cfg = ClaudeBalanceConfig.select().first()
            if cfg is None:
                ClaudeBalanceConfig(
                    balance_usd=float(body.balance_usd),
                    baseline_spent_usd=total_spent,
                )
            else:
                cfg.balance_usd = float(body.balance_usd)
                cfg.baseline_spent_usd = total_spent
                cfg.updated_at = datetime.utcnow()
        return self.get_balance()
