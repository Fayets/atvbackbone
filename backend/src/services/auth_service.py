from decouple import config


class AuthService:
    def verify_password(self, password: str) -> bool:
        expected = config("BACKBONE_PASSWORD", default="").strip()
        if not expected:
            return False
        return password == expected

    def is_configured(self) -> bool:
        return bool(config("BACKBONE_PASSWORD", default="").strip())
