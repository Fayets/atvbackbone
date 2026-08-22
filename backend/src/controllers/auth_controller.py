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
    username: str = ""
    password: str


class MemberLoginRequest(BaseModel):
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


def _build_session_token(role: str, subject: str) -> str:
    secret_key = config("SECRET_KEY", default="").strip()
    issued_at = str(int(time.time()))
    payload = f"{role}:{subject}:{issued_at}"
    signature = hmac.new(
        secret_key.encode(),
        payload.encode(),
        hashlib.sha256,
    ).hexdigest()
    return f"{payload}:{signature}"


def _session_from_token(token: str) -> dict | None:
    secret_key = config("SECRET_KEY", default="").strip()
    if not token or not secret_key:
        return None

    # Legacy admin tokens: issued_at:signature
    if token.count(":") == 1:
        issued_at, signature = token.split(":", 1)
        for username in _candidate_usernames():
            expected = hmac.new(
                secret_key.encode(),
                f"{username}:{issued_at}".encode(),
                hashlib.sha256,
            ).hexdigest()
            if hmac.compare_digest(signature, expected):
                return {"user": username, "role": "admin"}
        return None

    parts = token.split(":")
    if len(parts) != 4:
        return None

    role, subject, issued_at, signature = parts
    payload = f"{role}:{subject}:{issued_at}"
    expected = hmac.new(secret_key.encode(), payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        return None

    if role == "admin":
        if subject not in _candidate_usernames():
            return None
        return {"user": subject, "role": "admin"}

    if role == "member" and subject == "team":
        return {"user": "member", "role": "member"}

    return None


@router.post("/login")
def login(data: LoginRequest, response: Response):
    secret_key = config("SECRET_KEY", default="").strip()
    if not secret_key:
        raise HTTPException(
            status_code=503,
            detail="SECRET_KEY no configurada en el servidor.",
        )

    username = (data.username or "").strip()
    password = (data.password or "").strip()

    # Sin usuario + password compartida → acceso integrantes
    if not username and service.verify_member_password(password):
        token = _build_session_token("member", "team")
        response.set_cookie(**_session_cookie_kwargs(token))
        return {"ok": True, "user": "member", "role": "member"}

    if not service.is_configured():
        raise HTTPException(
            status_code=503,
            detail="No hay usuarios configurados en el servidor.",
        )

    verified = service.verify_credentials(username, password)
    if not verified:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = _build_session_token("admin", verified)
    response.set_cookie(**_session_cookie_kwargs(token))
    return {"ok": True, "user": verified, "role": "admin"}


@router.post("/login-member")
def login_member(data: MemberLoginRequest, response: Response):
    secret_key = config("SECRET_KEY", default="").strip()
    if not secret_key:
        raise HTTPException(
            status_code=503,
            detail="SECRET_KEY no configurada en el servidor.",
        )
    if not service.verify_member_password(data.password):
        raise HTTPException(status_code=401, detail="Contraseña incorrecta")

    token = _build_session_token("member", "team")
    response.set_cookie(**_session_cookie_kwargs(token))
    return {"ok": True, "user": "member", "role": "member"}


@router.get("/session")
def session(request: Request):
    token = request.cookies.get("backbone_session")
    if not token:
        raise HTTPException(status_code=401, detail="No autenticado")

    parsed = _session_from_token(token)
    if not parsed:
        raise HTTPException(status_code=401, detail="No autenticado")

    return parsed


@router.post("/logout")
def logout(response: Response):
    domain = config("COOKIE_DOMAIN", default=".atvos.io").strip() or None
    response.delete_cookie("backbone_session", domain=domain)
    return {"ok": True}
