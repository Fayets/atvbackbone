"""Cargar envíos de prueba: semana 1 de agosto 2026 para todos los miembros.

Uso: python seed_demo_submissions.py
"""

from __future__ import annotations

from pony.orm import db_session, flush

from src.db import init_db
from src.models import FormTemplate, Member, WeeklySubmission

WEEK = 1
MONTH = 8
YEAR = 2026


def _sample_answer(question) -> object:
    qtype = question.type
    text = (question.question or "").lower()
    options = question.options or []
    fields = question.fields or []

    if qtype == "options":
        # Preferir respuestas "positivas" / primera opción útil
        for opt in options:
            low = opt.lower()
            if low.startswith("sí") or low.startswith("si"):
                if "_______" in opt:
                    return opt.replace("_______________", "Detalle de prueba para la demo.")
                return opt
        if options:
            opt = options[0]
            if "_______" in opt:
                return opt.replace("_______________", "Detalle de prueba.")
            return opt
        return "Sí"

    if qtype == "options_multi":
        if not options:
            return []
        # Elegir una opción "Sí" si existe, si no la segunda
        for opt in options:
            if opt.lower().startswith("sí"):
                return [opt]
        return [options[min(1, len(options) - 1)]]

    if qtype == "fields":
        sample_fields = {}
        for i, field in enumerate(fields):
            fl = field.lower()
            if "usd" in fl or "proyección" in fl or "total" in fl or "cantidad" in fl:
                sample_fields[field] = str(10 + i * 3)
            elif "close" in fl or "tasa" in fl or "%" in fl:
                sample_fields[field] = "12%"
            elif "boost" in fl:
                sample_fields[field] = "Inactivos Boost: Ana Pérez, Carlos Ruiz (demo)."
            elif "mentor" in fl:
                sample_fields[field] = "Inactivos Mentoría: Laura Gómez (demo)."
            elif "win" in fl:
                sample_fields[field] = "Demo win: Cliente X $2K CC."
            elif "cerca" in fl or "nombre" in fl:
                sample_fields[field] = "Cliente Demo A, Cliente Demo B"
            else:
                sample_fields[field] = f"Dato de prueba · {field}"
        return sample_fields

    # field / follow-ups
    if "motivo" in text or question.num in ("—", "\u2014"):
        return "Motivo de prueba: cargado para demos del dashboard."
    if "cuál" in text or "cual" in text:
        return "Detalle de prueba: ítem A y B."
    if "descrip" in text:
        return "Descripción de prueba para ver el layout del reporte semanal."
    if "fathom" in text or "miro" in text or "nombre" in text:
        return "Paula López, Lorena Díaz, Cris González (demo)."
    if "friccion" in text or "falla" in text:
        return (
            "Reportes del equipo: tanto sistema de ventas como de mkt necesitan "
            "mejor uso diario. Demo de fricciones detectadas esta semana."
        )
    if "construir" in text or "resolver" in text or "objetivo" in text or "vas a hacer" in text:
        return (
            "1. Cerrar tareas pendientes del sprint.\n"
            "2. Seguir con automatizaciones.\n"
            "3. Revisar pipeline con el equipo.\n"
            "(Datos de prueba — semana 1 agosto)"
        )
    if "upsell" in text or "cliente" in text:
        return "Cliente Demo — oportunidad de upsell / seguimiento (prueba)."
    if "proyect" in text or "cobrar" in text:
        return "Proyección demo: USD 4.500 — cuotas de Cliente A y B."

    return f"Respuesta de prueba para: {question.question[:80]}"


@db_session
def seed() -> None:
    members = list(Member.select().order_by(Member.id))
    if not members:
        print("✗ No hay miembros")
        return

    created = 0
    updated = 0

    for member in members:
        template = FormTemplate.get(member=member)
        if not template:
            print(f"→ {member.name}: sin template, salteo")
            continue

        questions = sorted(template.questions, key=lambda q: q.order)
        answers = {str(q.id): _sample_answer(q) for q in questions}

        existing = WeeklySubmission.get(
            member=member,
            week_number=WEEK,
            month=MONTH,
            year=YEAR,
        )
        if existing:
            existing.answers = answers
            existing.fusible_ok = True
            updated += 1
            print(f"↻ {member.name}: actualizado")
        else:
            WeeklySubmission(
                member=member,
                template=template,
                week_number=WEEK,
                month=MONTH,
                year=YEAR,
                fusible_ok=True,
                answers=answers,
            )
            created += 1
            print(f"✓ {member.name}: creado")

    flush()
    print(f"\n✓ Demo semana {WEEK}/{MONTH}/{YEAR}: {created} creados, {updated} actualizados")


if __name__ == "__main__":
    init_db()
    seed()
