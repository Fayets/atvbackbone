from fastapi import APIRouter, Body, HTTPException

from src.schemas.settings import ClaudeApiKeyUpdate, ClaudeConfigOut, ClaudeTestOut
from src.services.settings_service import SettingsServices

router = APIRouter()
service = SettingsServices()


@router.get("/claude", response_model=ClaudeConfigOut)
def get_claude_config():
    try:
        return service.get_claude_config()
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al leer la configuración de Claude.",
        )


@router.put("/claude", response_model=ClaudeConfigOut)
def save_claude_api_key(data: ClaudeApiKeyUpdate):
    try:
        return service.save_claude_api_key(data)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al guardar la API key de Claude.",
        )


@router.delete("/claude", response_model=ClaudeConfigOut)
def delete_claude_api_key():
    try:
        return service.delete_claude_api_key()
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al quitar la API key de Claude.",
        )


@router.post("/claude/test", response_model=ClaudeTestOut)
def test_claude_connection(data: ClaudeApiKeyUpdate | None = Body(default=None)):
    try:
        return service.test_claude_connection(data)
    except HTTPException as exc:
        raise exc
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al probar la conexión con Claude.",
        )
