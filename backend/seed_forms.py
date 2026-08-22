"""Poblar templates y preguntas. Ejecutar desde backend/: python seed_forms.py

  --sync-nums     actualiza solo la numeración de templates existentes
  --resync NAME   reemplaza todas las preguntas del template de NAME desde seed
"""

import sys

from pony.orm import db_session

from seed_forms_data import FORMS_DATA
from src.db import init_db
from src.models import FormQuestion, FormTemplate, Member


def _create_questions(template: FormTemplate, questions: list) -> None:
    for i, q in enumerate(questions):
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


@db_session
def resync_member(member_name: str) -> None:
    form_data = FORMS_DATA.get(member_name)
    if not form_data:
        print(f"✗ No hay seed para {member_name}")
        return

    member = Member.get(name=member_name)
    if not member:
        print(f"✗ Member {member_name} not found")
        return

    template = FormTemplate.get(member=member)
    if not template:
        template = FormTemplate(
            member=member,
            title=form_data["title"],
            description=form_data.get("description") or "",
        )
    else:
        template.title = form_data["title"]
        template.description = form_data.get("description") or ""
        for q in list(template.questions):
            q.delete()

    _create_questions(template, form_data["questions"])
    print(f"✓ {member_name}: {len(form_data['questions'])} preguntas resincronizadas")


@db_session
def seed(*, sync_nums: bool = False) -> None:
    for member_name, form_data in FORMS_DATA.items():
        member = Member.get(name=member_name)
        if not member:
            print(f"✗ Member {member_name} not found — corré seed_members.py primero")
            continue

        existing = FormTemplate.get(member=member)
        if existing:
            if sync_nums:
                questions = sorted(existing.questions, key=lambda q: q.order)
                expected = form_data["questions"]
                if len(questions) != len(expected):
                    print(
                        f"✗ {member_name}: {len(questions)} en DB vs {len(expected)} en seed — no sincronizo"
                    )
                    continue
                changed = []
                for db_q, seed_q in zip(questions, expected):
                    if db_q.num != seed_q["num"]:
                        changed.append(f"{db_q.num}→{seed_q['num']}")
                        db_q.num = seed_q["num"]
                if changed:
                    print(f"✓ {member_name}: nums {', '.join(changed)}")
                else:
                    print(f"→ {member_name}: nums ok")
            else:
                print(f"→ Template de {member_name} ya existe, salteando")
            continue

        template = FormTemplate(
            member=member,
            title=form_data["title"],
            description=form_data.get("description") or "",
        )
        _create_questions(template, form_data["questions"])
        print(
            f"✓ Template de {member_name} creado con {len(form_data['questions'])} preguntas"
        )

    print("✓ Forms seeded")


if __name__ == "__main__":
    init_db()
    if "--resync" in sys.argv:
        idx = sys.argv.index("--resync")
        name = sys.argv[idx + 1] if idx + 1 < len(sys.argv) else ""
        if not name or name.startswith("--"):
            print("Uso: python seed_forms.py --resync Maite")
            sys.exit(1)
        resync_member(name)
    else:
        seed(sync_nums="--sync-nums" in sys.argv)
