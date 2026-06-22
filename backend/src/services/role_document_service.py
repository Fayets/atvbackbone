import re
from datetime import datetime
from pathlib import Path

from fastapi import HTTPException, UploadFile
from pony.orm import db_session, flush

from src.models import Member, RoleDocument
from src.schemas.role_document import RoleDocumentOut
from src.storage import (
    ALLOWED_ROLE_DOC_CONTENT_TYPES,
    ALLOWED_ROLE_DOC_EXTENSIONS,
    MAX_ROLE_DOC_BYTES,
    ensure_role_documents_dir,
)


def _safe_filename(name: str) -> str:
    base = Path(name).name
    return re.sub(r"[^a-zA-Z0-9._-]", "_", base) or "documento.html"


def _normalize_role_doc_filename(filename: str, content_type: str) -> str:
    name = _safe_filename(filename)
    lower = name.lower()
    if any(lower.endswith(ext) for ext in ALLOWED_ROLE_DOC_EXTENSIONS):
        return name
    if "html" in content_type:
        return f"{Path(name).stem}.html"
    if "pdf" in content_type:
        return f"{Path(name).stem}.pdf"
    return f"{name}.html"


def _to_out(doc: RoleDocument) -> RoleDocumentOut:
    return RoleDocumentOut(
        id=doc.id,
        member_id=doc.member.id,
        member_name=doc.member.name,
        member_role=doc.member.role,
        file_url=doc.file_url,
        file_name=doc.file_name,
        uploaded_at=doc.uploaded_at,
    )


def _delete_file_if_exists(file_url: str) -> None:
    prefix = "/api/files/role-documents/"
    if not file_url.startswith(prefix):
        return
    path = ensure_role_documents_dir() / file_url.removeprefix(prefix)
    if path.is_file():
        path.unlink()


class DocumentService:
    def list_role_documents(self) -> list[RoleDocumentOut]:
        with db_session:
            docs = list(RoleDocument.select().order_by(RoleDocument.id))
            return [_to_out(doc) for doc in docs]

    def get_by_member_id(self, member_id: int) -> RoleDocumentOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")
            if not member.role_document:
                raise HTTPException(status_code=404, detail="Role document not found")
            return _to_out(member.role_document)

    async def upsert_for_member(self, member_id: int, file: UploadFile) -> RoleDocumentOut:
        content_type = (file.content_type or "").split(";")[0].strip().lower()
        filename_hint = file.filename or ""
        ext_ok = filename_hint.lower().endswith(ALLOWED_ROLE_DOC_EXTENSIONS)
        type_ok = content_type in ALLOWED_ROLE_DOC_CONTENT_TYPES
        if not type_ok and not ext_ok:
            raise HTTPException(
                status_code=400,
                detail="Solo se permiten archivos HTML (.html) o PDF (.pdf)",
            )
        if not type_ok and ext_ok:
            if filename_hint.lower().endswith(".pdf"):
                content_type = "application/pdf"
            else:
                content_type = "text/html"

        raw = await file.read()
        if not raw:
            raise HTTPException(status_code=400, detail="El archivo está vacío")
        if len(raw) > MAX_ROLE_DOC_BYTES:
            raise HTTPException(status_code=400, detail="El archivo supera el máximo de 20MB")

        original_name = _normalize_role_doc_filename(
            filename_hint or "documento.html",
            content_type,
        )

        upload_dir = ensure_role_documents_dir()
        stored_name = f"member_{member_id}_{int(datetime.utcnow().timestamp())}_{original_name}"
        stored_path = upload_dir / stored_name
        stored_path.write_bytes(raw)

        file_url = f"/api/files/role-documents/{stored_name}"

        with db_session:
            member = Member.get(id=member_id)
            if not member:
                stored_path.unlink(missing_ok=True)
                raise HTTPException(status_code=404, detail="Member not found")

            existing = member.role_document
            if existing:
                _delete_file_if_exists(existing.file_url)
                existing.file_url = file_url
                existing.file_name = original_name
                existing.uploaded_at = datetime.utcnow()
                flush()
                return _to_out(existing)

            doc = RoleDocument(member=member, file_url=file_url, file_name=original_name)
            flush()
            return _to_out(doc)

    def delete_for_member(self, member_id: int) -> None:
        with db_session:
            member = Member.get(id=member_id)
            if not member or not member.role_document:
                raise HTTPException(status_code=404, detail="Role document not found")
            _delete_file_if_exists(member.role_document.file_url)
            member.role_document.delete()
