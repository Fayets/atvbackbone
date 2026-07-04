import re
from datetime import datetime
from pathlib import Path

from fastapi import HTTPException, UploadFile
from pony.orm import db_session, flush

from src.models import Member, WeeklySubmissionPdf
from src.schemas.weekly_submission_pdf import WeeklySubmissionPdfOut
from src.storage import (
    ALLOWED_WEEKLY_PDF_CONTENT_TYPES,
    ALLOWED_WEEKLY_PDF_EXTENSIONS,
    MAX_WEEKLY_PDF_BYTES,
    ensure_weekly_submission_pdfs_dir,
    resolve_weekly_pdf_path,
    weekly_pdf_file_url,
    weekly_pdf_stored_name,
)


def _safe_filename(name: str) -> str:
    base = Path(name).name
    return re.sub(r"[^a-zA-Z0-9._-]", "_", base) or "formulario.pdf"


def _normalize_pdf_filename(filename: str) -> str:
    name = _safe_filename(filename)
    if name.lower().endswith(".pdf"):
        return name
    return f"{Path(name).stem}.pdf"


def _to_out(doc: WeeklySubmissionPdf) -> WeeklySubmissionPdfOut:
    return WeeklySubmissionPdfOut(
        id=doc.id,
        member_id=doc.member.id,
        member_name=doc.member.name,
        week_number=doc.week_number,
        month=doc.month,
        year=doc.year,
        file_url=doc.file_url,
        file_name=doc.file_name,
        uploaded_at=doc.uploaded_at,
    )


def _delete_file_if_exists(file_url: str) -> None:
    if not file_url.startswith("/api/files/weekly-submission-pdfs/"):
        return
    path = ensure_weekly_submission_pdfs_dir() / weekly_pdf_stored_name(file_url)
    if path.is_file():
        path.unlink()


def _sync_doc_file_url(doc: WeeklySubmissionPdf) -> None:
    path = resolve_weekly_pdf_path(
        member_id=doc.member.id,
        week_number=doc.week_number,
        month=doc.month,
        year=doc.year,
        file_url=doc.file_url,
    )
    if path is None:
        return
    resolved_url = weekly_pdf_file_url(path.name)
    if doc.file_url != resolved_url:
        doc.file_url = resolved_url


class WeeklySubmissionPdfService:
    def sync_file_urls_for_month(self, month: int, year: int) -> int:
        updated = 0
        with db_session:
            docs = [
                doc
                for doc in list(WeeklySubmissionPdf.select())
                if doc.month == month and doc.year == year
            ]
            for doc in docs:
                before = doc.file_url
                _sync_doc_file_url(doc)
                if doc.file_url != before:
                    updated += 1
        return updated

    def sync_all_file_urls(self) -> int:
        updated = 0
        with db_session:
            for doc in list(WeeklySubmissionPdf.select()):
                before = doc.file_url
                _sync_doc_file_url(doc)
                if doc.file_url != before:
                    updated += 1
        return updated
    def list_by_month(self, month: int, year: int) -> list[WeeklySubmissionPdfOut]:
        with db_session:
            docs = [
                doc
                for doc in list(WeeklySubmissionPdf.select().order_by(WeeklySubmissionPdf.id))
                if doc.month == month and doc.year == year
            ]
            for doc in docs:
                _sync_doc_file_url(doc)
            return [_to_out(doc) for doc in docs]

    def get_by_week(
        self,
        member_id: int,
        week_number: int,
        month: int,
        year: int,
    ) -> WeeklySubmissionPdfOut:
        with db_session:
            doc = WeeklySubmissionPdf.get(
                member=member_id,
                week_number=week_number,
                month=month,
                year=year,
            )
            if not doc:
                raise HTTPException(status_code=404, detail="PDF not found")
            _sync_doc_file_url(doc)
            return _to_out(doc)

    async def upsert_for_week(
        self,
        member_id: int,
        week_number: int,
        month: int,
        year: int,
        file: UploadFile,
    ) -> WeeklySubmissionPdfOut:
        content_type = (file.content_type or "").split(";")[0].strip().lower()
        filename_hint = file.filename or ""
        ext_ok = filename_hint.lower().endswith(ALLOWED_WEEKLY_PDF_EXTENSIONS)
        type_ok = content_type in ALLOWED_WEEKLY_PDF_CONTENT_TYPES
        if not type_ok and not ext_ok:
            raise HTTPException(status_code=400, detail="Solo se permiten archivos PDF (.pdf)")

        raw = await file.read()
        if not raw:
            raise HTTPException(status_code=400, detail="El archivo está vacío")
        if len(raw) > MAX_WEEKLY_PDF_BYTES:
            raise HTTPException(status_code=400, detail="El archivo supera el máximo de 20MB")

        original_name = _normalize_pdf_filename(filename_hint or "formulario.pdf")
        upload_dir = ensure_weekly_submission_pdfs_dir()
        stored_name = (
            f"member_{member_id}_w{week_number}_{month}_{year}_"
            f"{int(datetime.utcnow().timestamp())}_{original_name}"
        )
        stored_path = upload_dir / stored_name
        stored_path.write_bytes(raw)
        file_url = f"/api/files/weekly-submission-pdfs/{stored_name}"

        with db_session:
            member = Member.get(id=member_id)
            if not member:
                stored_path.unlink(missing_ok=True)
                raise HTTPException(status_code=404, detail="Member not found")

            existing = WeeklySubmissionPdf.get(
                member=member,
                week_number=week_number,
                month=month,
                year=year,
            )
            if existing:
                _delete_file_if_exists(existing.file_url)
                existing.file_url = file_url
                existing.file_name = original_name
                existing.uploaded_at = datetime.utcnow()
                flush()
                return _to_out(existing)

            doc = WeeklySubmissionPdf(
                member=member,
                week_number=week_number,
                month=month,
                year=year,
                file_url=file_url,
                file_name=original_name,
            )
            flush()
            return _to_out(doc)

    def delete_for_week(
        self,
        member_id: int,
        week_number: int,
        month: int,
        year: int,
    ) -> None:
        with db_session:
            doc = WeeklySubmissionPdf.get(
                member=member_id,
                week_number=week_number,
                month=month,
                year=year,
            )
            if not doc:
                raise HTTPException(status_code=404, detail="PDF not found")
            path = resolve_weekly_pdf_path(
                member_id=member_id,
                week_number=week_number,
                month=month,
                year=year,
                file_url=doc.file_url,
            )
            if path and path.is_file():
                path.unlink()
            doc.delete()
