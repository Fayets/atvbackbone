"""Poblar templates y preguntas. Ejecutar desde backend/: python seed_forms.py"""

from pony.orm import db_session

from seed_forms_data import FORMS_DATA
from src.db import init_db
from src.models import FormQuestion, FormTemplate, Member


@db_session
def seed() -> None:
    for member_name, form_data in FORMS_DATA.items():
        member = Member.get(name=member_name)
        if not member:
            print(f"✗ Member {member_name} not found — corré seed_members.py primero")
            continue

        existing = FormTemplate.get(member=member)
        if existing:
            print(f"→ Template de {member_name} ya existe, salteando")
            continue

        template = FormTemplate(
            member=member,
            title=form_data["title"],
            description=form_data.get("description") or "",
        )

        for i, q in enumerate(form_data["questions"]):
            question_kwargs = {
                "template": template,
                "num": q["num"],
                "question": q["question"],
                "type": q["type"],
                "order": i,
                "is_fusible": q.get("is_fusible", False),
            }
            if q.get("options") is not None:
                question_kwargs["options"] = q["options"]
            if q.get("fields") is not None:
                question_kwargs["fields"] = q["fields"]
            FormQuestion(**question_kwargs)

        print(
            f"✓ Template de {member_name} creado con {len(form_data['questions'])} preguntas"
        )

    print("✓ Forms seeded")


if __name__ == "__main__":
    init_db()
    seed()
