import hashlib
import hmac
import time

from decouple import config
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel

from src.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])
service = AuthService()


class LoginRequest(BaseModel):
    password: str


def _session_cookie_kwargs(token: str) -> dict:
    kwargs = {
        "key": "backbone_session",
        "value": token,
        "httponly": True,
        "samesite": "lax",
        "max_age": 60 * 60 * 24 * 7,
    }
    domain = config("COOKIE_DOMAIN", default=".atvos.io").strip()
    if domain:
        kwargs["domain"] = domain
    if config("COOKIE_SECURE", default="true").lower() == "true":
        kwargs["secure"] = True
    return kwargs


@router.post("/login")
def login(data: LoginRequest, response: Response):
    if not service.is_configured():
        raise HTTPException(
            status_code=503,
            detail="BACKBONE_PASSWORD no configurada en el servidor.",
        )
    if not service.verify_password(data.password):
        raise HTTPException(status_code=401, detail="Contraseña incorrecta")
    secret_key = config("SECRET_KEY", default="").strip()
    if not secret_key:
        raise HTTPException(
            status_code=503,
            detail="SECRET_KEY no configurada en el servidor.",
        )
    token = hmac.new(
        secret_key.encode(),
        f"juan:{int(time.time())}".encode(),
        hashlib.sha256,
    ).hexdigest()
    response.set_cookie(**_session_cookie_kwargs(token))
    return {"ok": True}


@router.get("/session")
def session(request: Request):
    token = request.cookies.get("backbone_session")
    if not token:
        raise HTTPException(status_code=401, detail="No autenticado")
    return {"user": "juan"}


@router.post("/logout")
def logout(response: Response):
    domain = config("COOKIE_DOMAIN", default=".atvos.io").strip() or None
    response.delete_cookie("backbone_session", domain=domain)
    return {"ok": True}
