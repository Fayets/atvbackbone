import json
import os
import re
from pathlib import Path
from typing import Any

from decouple import Config, RepositoryEnv, config

try:
    from anthropic._constants import MODEL_NONSTREAMING_TOKENS as _ANTHROPIC_MODEL_NONSTREAMING_TOKENS
except ImportError:
    _ANTHROPIC_MODEL_NONSTREAMING_TOKENS = {}

_HR_LINE_RE = re.compile(r"^\s*(?:-{3,}|={3,}|\*{3,}|_{3,})\s*$")


def read_setting(name: str, default: str = "") -> str:
    env_value = (os.getenv(name) or "").strip()
    if env_value:
        return env_value

    from_decouple = (config(name, default="") or "").strip()
    if from_decouple:
        return from_decouple

    env_path = Path(__file__).resolve().parents[1] / ".env"
    if env_path.exists():
        repo = RepositoryEnv(str(env_path))
        value = (Config(repo)(name, default=default) or "").strip()
        if value:
            return value
    return default


def extract_message_text(message: Any) -> str:
    parts: list[str] = []
    for block in message.content:
        if getattr(block, "type", None) == "text":
            parts.append(block.text)
    return "".join(parts).strip()


def strip_horizontal_rule_lines(text: str) -> str:
    lines = [ln for ln in (text or "").splitlines() if not _HR_LINE_RE.match(ln)]
    return "\n".join(lines)


def extract_pdf_text(path: Path, limit: int = 12_000) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        parts: list[str] = []
        for page in reader.pages:
            page_text = (page.extract_text() or "").strip()
            if page_text:
                parts.append(page_text)
        full = "\n".join(parts).strip()
        if not full:
            return "[PDF sin texto extraíble — puede ser escaneado o basado en imágenes.]"
        return trim_text(full, limit)
    except Exception:
        return f"[No se pudo leer el contenido del PDF: {path.name}]"


def trim_text(value: str | None, limit: int) -> str:
    s = (value or "").strip()
    if len(s) <= limit:
        return s
    return f"{s[:limit]}\n...[truncado]"


def strip_html(html: str) -> str:
    s = re.sub(r"<script[^>]*>[\s\S]*?</script>", " ", html, flags=re.I)
    s = re.sub(r"<style[^>]*>[\s\S]*?</style>", " ", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def clamp_max_tokens_for_api(max_tokens: int, user_message: str, system: str | None) -> int:
    ctx = 200_000
    approx_in = max(1024, (len(user_message or "") + len(system or "")) // 2 + 8192)
    budget = ctx - approx_in
    cap = min(max(256, budget), max(1, int(max_tokens)))
    return max(1, cap)


def clamp_max_tokens_streaming(max_tokens: int, user_message: str, system: str | None) -> int:
    ctx = 200_000
    approx_in = max(1024, (len(user_message or "") + len(system or "")) // 2 + 8192)
    budget = ctx - approx_in
    stream_ceil = 64_000
    return max(1, min(int(max_tokens), max(256, budget), stream_ceil))


def anthropic_sdk_nonstreaming_output_cap(model: str) -> int:
    m = (model or "").strip()
    explicit = _ANTHROPIC_MODEL_NONSTREAMING_TOKENS.get(m)
    if explicit is not None:
        return int(explicit)
    return 21_333


def estimate_cost_usd(model: str, input_tokens: int, output_tokens: int) -> float:
    m = (model or "").lower()
    if "haiku" in m:
        # Haiku 4.5: $1 / $5 per MTok
        input_rate, output_rate = 1.0, 5.0
    elif "opus-4-7" in m or "opus-5" in m:
        input_rate, output_rate = 5.0, 25.0
    elif "opus" in m:
        input_rate, output_rate = 15.0, 75.0
    else:
        input_rate, output_rate = 3.0, 15.0
    return (max(0, input_tokens) / 1_000_000) * input_rate + (
        max(0, output_tokens) / 1_000_000
    ) * output_rate


def dumps_ndjson(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False) + "\n"
