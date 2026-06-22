from datetime import datetime

from fastapi import HTTPException
from pony.orm import db_session

from src.models import FormQuestion, FormTemplate, Member
from src.schemas.form_template import (
    FormTemplateOut,
    FormTemplateUpdate,
    QuestionOut,
    QuestionUpdateIn,
)


def _json_str_list(value) -> list[str] | None:
    if value is None:
        return None
    if isinstance(value, list):
        return value if value else None
    return None


def _question_json_columns(
    qtype: str, options: list[str] | None, fields: list[str] | None
) -> tuple[list, list]:
    """Pony Json opcionales no aceptan None; usamos listas vacías."""
    if qtype in ("options", "options_multi"):
        return list(options or []), []
    if qtype == "fields":
        return [], list(fields or [])
    return [], []


def _question_to_out(question: FormQuestion) -> QuestionOut:
    return QuestionOut(
        id=question.id,
        num=question.num,
        question=question.question,
        type=question.type,
        options=_json_str_list(question.options),
        fields=_json_str_list(question.fields),
        order=question.order,
        is_fusible=question.is_fusible,
    )


def _template_to_out(template: FormTemplate) -> FormTemplateOut:
    questions = sorted(template.questions, key=lambda q: q.order)
    return FormTemplateOut(
        id=template.id,
        member_id=template.member.id,
        member_name=template.member.name,
        title=template.title,
        description=template.description,
        questions=[_question_to_out(q) for q in questions],
        created_at=template.created_at,
        updated_at=template.updated_at,
    )


class FormTemplateService:
    def get_all_templates(self) -> list[FormTemplateOut]:
        with db_session:
            templates = list(FormTemplate.select().order_by(FormTemplate.id))
            return [_template_to_out(t) for t in templates]

    def get_template_by_member_id(self, member_id: int) -> FormTemplateOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")
            template = FormTemplate.get(member=member)
            if not template:
                raise HTTPException(status_code=404, detail="Template not found")
            return _template_to_out(template)

    def get_template_by_member_name(self, name: str) -> FormTemplateOut:
        with db_session:
            member = Member.get(name=name)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")
            template = FormTemplate.get(member=member)
            if not template:
                raise HTTPException(status_code=404, detail="Template not found")
            return _template_to_out(template)

    def update_template(self, template_id: int, data: FormTemplateUpdate) -> FormTemplateOut:
        with db_session:
            template = FormTemplate.get(id=template_id)
            if not template:
                raise HTTPException(status_code=404, detail="Template not found")

            if data.title is not None:
                template.title = data.title
            if data.description is not None:
                template.description = data.description
            if data.questions is not None:
                self._sync_questions(template, data.questions)
            template.updated_at = datetime.utcnow()

            return _template_to_out(template)

    def _sync_questions(
        self, template: FormTemplate, questions: list[QuestionUpdateIn]
    ) -> None:
        incoming_ids = {q.id for q in questions if q.id is not None}
        for existing in list(template.questions):
            if existing.id not in incoming_ids:
                existing.delete()

        for qdata in questions:
            options, fields = _question_json_columns(
                qdata.type, qdata.options, qdata.fields
            )

            if qdata.id is not None:
                question = FormQuestion.get(id=qdata.id)
                if not question or question.template.id != template.id:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Pregunta inválida: id {qdata.id}",
                    )
                question.num = qdata.num
                question.question = qdata.question
                question.type = qdata.type
                question.options = options
                question.fields = fields
                question.order = qdata.order
                question.is_fusible = qdata.is_fusible
            else:
                FormQuestion(
                    template=template,
                    num=qdata.num,
                    question=qdata.question,
                    type=qdata.type,
                    options=options,
                    fields=fields,
                    order=qdata.order,
                    is_fusible=qdata.is_fusible,
                )
