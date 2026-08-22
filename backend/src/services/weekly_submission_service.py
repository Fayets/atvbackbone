from fastapi import HTTPException
from pony.orm import db_session, flush

from src.models import FormQuestion, FormTemplate, Member, WeeklySubmission
from src.schemas.weekly_submission import SubmissionCreate, SubmissionOut, SubmissionUpdate


def _fusible_ok_from_answer(answer: str) -> bool:
    normalized = (answer or "").strip().lower()
    return normalized.startswith("sí") or normalized.startswith("si")


def _submission_to_out(submission: WeeklySubmission) -> SubmissionOut:
    return SubmissionOut(
        id=submission.id,
        member_id=submission.member.id,
        member_name=submission.member.name,
        week_number=submission.week_number,
        month=submission.month,
        year=submission.year,
        fusible_ok=submission.fusible_ok,
        answers=submission.answers,
        submitted_at=submission.submitted_at,
    )


class WeeklySubmissionService:
    def _compute_fusible_ok(self, template: FormTemplate, answers: dict) -> bool:
        fusible_question = FormQuestion.get(template=template, is_fusible=True)
        if not fusible_question:
            return True
        answer = answers.get(str(fusible_question.id), "")
        if isinstance(answer, list):
            answer = answer[0] if answer else ""
        return _fusible_ok_from_answer(str(answer))

    def create_submission(self, data: SubmissionCreate) -> SubmissionOut:
        with db_session:
            member = Member.get(id=data.member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            template = FormTemplate.get(member=member)
            if not template:
                raise HTTPException(status_code=404, detail="Template not found")

            existing = WeeklySubmission.get(
                member=member,
                week_number=data.week_number,
                month=data.month,
                year=data.year,
            )
            if existing:
                raise HTTPException(
                    status_code=400,
                    detail="Submission already exists for this week",
                )

            fusible_ok = self._compute_fusible_ok(template, data.answers)

            submission = WeeklySubmission(
                member=member,
                template=template,
                week_number=data.week_number,
                month=data.month,
                year=data.year,
                fusible_ok=fusible_ok,
                answers=data.answers,
            )
            flush()
            return _submission_to_out(submission)

    def update_submission_by_week(
        self,
        member_id: int,
        week: int,
        month: int,
        year: int,
        data: SubmissionUpdate,
    ) -> SubmissionOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            submission = WeeklySubmission.get(
                member=member,
                week_number=week,
                month=month,
                year=year,
            )
            if not submission:
                raise HTTPException(status_code=404, detail="Submission not found")

            submission.answers = data.answers
            submission.fusible_ok = self._compute_fusible_ok(submission.template, data.answers)
            flush()
            return _submission_to_out(submission)

    def delete_submission_by_week(
        self, member_id: int, week: int, month: int, year: int
    ) -> None:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            submission = WeeklySubmission.get(
                member=member,
                week_number=week,
                month=month,
                year=year,
            )
            if not submission:
                raise HTTPException(status_code=404, detail="Submission not found")
            submission.delete()

    def get_submissions_by_member(self, member_id: int) -> list[SubmissionOut]:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            submissions = [
                s for s in list(WeeklySubmission.select()) if s.member.id == member_id
            ]
            submissions.sort(key=lambda s: (s.year, s.month, s.week_number))
            return [_submission_to_out(s) for s in submissions]

    def get_submission_by_week(
        self, member_id: int, week: int, month: int, year: int
    ) -> SubmissionOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            submission = WeeklySubmission.get(
                member=member,
                week_number=week,
                month=month,
                year=year,
            )
            if not submission:
                raise HTTPException(status_code=404, detail="Submission not found")
            return _submission_to_out(submission)

    def get_all_submissions_by_month(self, month: int, year: int) -> list[SubmissionOut]:
        with db_session:
            submissions = [
                s
                for s in list(WeeklySubmission.select())
                if s.month == month and s.year == year
            ]
            submissions.sort(key=lambda s: (s.member.id, s.week_number))
            return [_submission_to_out(s) for s in submissions]
