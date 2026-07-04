from decouple import config
from pony.orm import db_session

from src.models import AppUser


class AuthService:
    def verify_credentials(self, username: str, password: str) -> str | None:
        normalized_username = (username or "").strip().lower()
        normalized_password = (password or "").strip()

        if not normalized_username or not normalized_password:
            return None

        with db_session:
            user = AppUser.get(username=normalized_username)
            if user and user.password == normalized_password:
                return user.username

        if normalized_username == "juan":
            expected = config("BACKBONE_PASSWORD", default="").strip()
            if expected and normalized_password == expected:
                return "juan"

        return None

    def is_configured(self) -> bool:
        with db_session:
            if AppUser.select().first() is not None:
                return True
        return bool(config("BACKBONE_PASSWORD", default="").strip())
