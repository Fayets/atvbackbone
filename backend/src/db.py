from urllib.parse import parse_qs, unquote, urlparse

from decouple import config
from pony.orm import Database

db = Database()


def _bind_postgres_from_url(database_url: str) -> None:
    parsed = urlparse(database_url)
    if parsed.scheme not in ("postgresql", "postgres"):
        raise ValueError("DATABASE_URL debe usar esquema postgresql://")

    query = parse_qs(parsed.query)
    sslmode = query.get("sslmode", [config("DB_SSLMODE", default="require")])[0]

    params = {
        "provider": "postgres",
        "user": unquote(parsed.username or ""),
        "password": unquote(parsed.password or ""),
        "host": parsed.hostname or "localhost",
        "port": parsed.port or 5432,
        "database": (parsed.path or "/").lstrip("/"),
        "sslmode": sslmode,
    }
    db.bind(**params)


def _bind_database() -> None:
    database_url = config("DATABASE_URL", default="")
    if database_url:
        _bind_postgres_from_url(database_url)
        return

    provider = config("DB_PROVIDER", default="sqlite")

    if provider == "sqlite":
        db.bind(
            provider="sqlite",
            filename=config("DB_FILENAME", default="database.sqlite"),
            create_db=True,
        )
        return

    if provider == "postgres":
        params = {
            "provider": "postgres",
            "user": config("DB_USER"),
            "password": config("DB_PASSWORD"),
            "host": config("DB_HOST"),
            "port": config("DB_PORT", default=5432, cast=int),
            "database": config("DB_NAME"),
        }
        sslmode = config("DB_SSLMODE", default="")
        if sslmode:
            params["sslmode"] = sslmode
        db.bind(**params)
        return

    raise ValueError(f"DB_PROVIDER no soportado: {provider}")


def init_db() -> None:
    _bind_database()
    import src.models  # noqa: F401

    db.generate_mapping(create_tables=True)
