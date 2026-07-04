"""Crear usuarios de acceso. Ejecutar desde backend/: python seed_users.py"""

from pony.orm import db_session

from src.db import init_db
from src.models import AppUser

USERS = [
    {"username": "juanx", "password": "juanx"},
]


@db_session
def seed() -> None:
    for user_data in USERS:
        username = user_data["username"].strip().lower()
        existing = AppUser.get(username=username)
        if existing:
            existing.password = user_data["password"]
            print(f"→ Usuario {username} actualizado")
            continue

        AppUser(username=username, password=user_data["password"])
        print(f"✓ Usuario {username} creado")

    print("✓ Usuarios listos")


if __name__ == "__main__":
    init_db()
    seed()
