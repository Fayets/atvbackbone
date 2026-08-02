from datetime import datetime

from anthropic import APIStatusError, Anthropic
from decouple import config
from fastapi import HTTPException
from pony.orm import db_session

from src.claude_utils import read_setting
from src.models import AppSetting
from src.schemas.settings import ClaudeApiKeyUpdate, ClaudeConfigOut, ClaudeTestOut

CLAUDE_API_KEY_SETTING = "claude_api_key"


def _mask_api_key(api_key: str) -> str:
    key = (api_key or "").strip()
    if len(key) <= 12:
        return "••••••••"
    return f"{key[:8]}…{key[-4:]}"


def _get_db_api_key() -> str | None:
    with db_session:
        row = AppSetting.get(key=CLAUDE_API_KEY_SETTING)
        if not row:
            return None
        value = (row.value or "").strip()
        return value or None


def get_effective_claude_api_key() -> tuple[str | None, str]:
    db_key = _get_db_api_key()
    if db_key:
        return db_key, "database"

    env_key = config("ANTHROPIC_API_KEY", default="").strip()
    if env_key:
        return env_key, "env"

    return None, "none"


def _test_anthropic_key(api_key: str) -> tuple[bool, str]:
    model = read_setting("ANTHROPIC_MODEL", default="claude-haiku-4-5")
    try:
        client = Anthropic(api_key=api_key)
        client.messages.create(
            model=model,
            max_tokens=1,
            messages=[{"role": "user", "content": "ok"}],
        )
        return True, "Conexión exitosa con la API de Claude."
    except APIStatusError as exc:
        if getattr(exc, "status_code", None) == 401:
            return False, "API key inválida o sin permisos."
        return False, str(exc) or "Error de Anthropic."
    except Exception:
        return False, "No se pudo conectar con Anthropic. Revisá la clave y el modelo."


class SettingsServices:
    def get_claude_config(self) -> ClaudeConfigOut:
        api_key, source = get_effective_claude_api_key()
        if not api_key:
            return ClaudeConfigOut(connected=False, masked_key=None, source="none")

        return ClaudeConfigOut(
            connected=True,
            masked_key=_mask_api_key(api_key),
            source=source,  # type: ignore[arg-type]
        )

    def save_claude_api_key(self, data: ClaudeApiKeyUpdate) -> ClaudeConfigOut:
        api_key = data.api_key.strip()
        if not api_key:
            raise HTTPException(status_code=400, detail="La API key no puede estar vacía.")

        ok, message = _test_anthropic_key(api_key)
        if not ok:
            raise HTTPException(status_code=400, detail=message)

        with db_session:
            row = AppSetting.get(key=CLAUDE_API_KEY_SETTING)
            if row:
                row.value = api_key
                row.updated_at = datetime.utcnow()
            else:
                AppSetting(key=CLAUDE_API_KEY_SETTING, value=api_key)

        return self.get_claude_config()

    def delete_claude_api_key(self) -> ClaudeConfigOut:
        with db_session:
            row = AppSetting.get(key=CLAUDE_API_KEY_SETTING)
            if row:
                row.delete()

        return self.get_claude_config()

    def test_claude_connection(self, data: ClaudeApiKeyUpdate | None = None) -> ClaudeTestOut:
        if data and data.api_key.strip():
            api_key = data.api_key.strip()
        else:
            api_key, _ = get_effective_claude_api_key()
            if not api_key:
                raise HTTPException(
                    status_code=400,
                    detail="No hay API key configurada. Guardá una clave primero.",
                )

        ok, message = _test_anthropic_key(api_key)
        return ClaudeTestOut(ok=ok, message=message)
