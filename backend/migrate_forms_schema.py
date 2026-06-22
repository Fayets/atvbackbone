"""Migrar esquema de formularios (recrea weekly_submissions con columna template).

Ejecutar una vez desde backend/: python migrate_forms_schema.py
"""

from pony.orm import db_session

from src.db import _bind_database, db


def migrate() -> None:
    _bind_database()
    import src.models  # noqa: F401

    with db_session:
        db.execute("DROP TABLE IF EXISTS weekly_submissions CASCADE")

    db.generate_mapping(create_tables=True)
    print("✓ Esquema de formularios actualizado")


if __name__ == "__main__":
    migrate()
