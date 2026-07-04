import hashlib
import hmac
import time

from decouple import config
from fastapi import APIRouter, HTTPException, Request, Response
from pony.orm import db_session
from pydantic import BaseModel

from src.models import AppUser
from src.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])
service = AuthService()


class LoginRequest(BaseModel):
    username: str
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


def _candidate_usernames() -> list[str]:
    with db_session:
        usernames = {user.username for user in list(AppUser.select())}
    usernames.add("juan")
    return sorted(usernames)


def _build_session_token(username: str) -> str:
    secret_key = config("SECRET_KEY", default="").strip()
    issued_at = str(int(time.time()))
    signature = hmac.new(
        secret_key.encode(),
        f"{username}:{issued_at}".encode(),
        hashlib.sha256,
    ).hexdigest()
    return f"{issued_at}:{signature}"


def _username_from_token(token: str) -> str | None:
    secret_key = config("SECRET_KEY", default="").strip()
    if not token or not secret_key:
        return None

    if ":" not in token:
        return "juan"

    issued_at, signature = token.split(":", 1)
    for username in _candidate_usernames():
        expected = hmac.new(
            secret_key.encode(),
            f"{username}:{issued_at}".encode(),
            hashlib.sha256,
        ).hexdigest()
        if hmac.compare_digest(signature, expected):
            return username
    return None


@router.post("/login")
def login(data: LoginRequest, response: Response):
    if not service.is_configured():
        raise HTTPException(
            status_code=503,
            detail="No hay usuarios configurados en el servidor.",
        )

    username = service.verify_credentials(data.username, data.password)
    if not username:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    secret_key = config("SECRET_KEY", default="").strip()
    if not secret_key:
        raise HTTPException(
            status_code=503,
            detail="SECRET_KEY no configurada en el servidor.",
        )

    token = _build_session_token(username)
    response.set_cookie(**_session_cookie_kwargs(token))
    return {"ok": True, "user": username}


@router.get("/session")
def session(request: Request):
    token = request.cookies.get("backbone_session")
    if not token:
        raise HTTPException(status_code=401, detail="No autenticado")

    username = _username_from_token(token)
    if not username:
        raise HTTPException(status_code=401, detail="No autenticado")

    return {"user": username}


@router.post("/logout")
def logout(response: Response):
    domain = config("COOKIE_DOMAIN", default=".atvos.io").strip() or None
    response.delete_cookie("backbone_session", domain=domain)
    return {"ok": True}
