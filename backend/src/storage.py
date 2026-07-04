from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ROLE_DOCUMENTS_DIR = BACKEND_ROOT / "uploads" / "role_documents"
WEEKLY_SUBMISSION_PDFS_DIR = BACKEND_ROOT / "uploads" / "weekly_submission_pdfs"

MAX_ROLE_DOC_BYTES = 20 * 1024 * 1024
MAX_WEEKLY_PDF_BYTES = 20 * 1024 * 1024

ALLOWED_ROLE_DOC_CONTENT_TYPES = frozenset({
    "text/html",
    "application/xhtml+xml",
    "application/pdf",
    "application/x-pdf",
})

ALLOWED_ROLE_DOC_EXTENSIONS = (".html", ".htm", ".pdf")

ALLOWED_WEEKLY_PDF_CONTENT_TYPES = frozenset({
    "application/pdf",
    "application/x-pdf",
})

ALLOWED_WEEKLY_PDF_EXTENSIONS = (".pdf",)


def ensure_role_documents_dir() -> Path:
    ROLE_DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    return ROLE_DOCUMENTS_DIR


def ensure_weekly_submission_pdfs_dir() -> Path:
    WEEKLY_SUBMISSION_PDFS_DIR.mkdir(parents=True, exist_ok=True)
    return WEEKLY_SUBMISSION_PDFS_DIR


WEEKLY_PDF_URL_PREFIX = "/api/files/weekly-submission-pdfs/"


def weekly_pdf_stored_name(file_url: str) -> str:
    if file_url.startswith(WEEKLY_PDF_URL_PREFIX):
        return file_url.removeprefix(WEEKLY_PDF_URL_PREFIX)
    return file_url.lstrip("/")


def weekly_pdf_file_url(stored_name: str) -> str:
    return f"{WEEKLY_PDF_URL_PREFIX}{stored_name}"


def resolve_weekly_pdf_path(
    *,
    member_id: int,
    week_number: int,
    month: int,
    year: int,
    file_url: str | None = None,
) -> Path | None:
    upload_dir = ensure_weekly_submission_pdfs_dir()
    if file_url:
        path = upload_dir / weekly_pdf_stored_name(file_url)
        if path.is_file():
            return path
    pattern = f"member_{member_id}_w{week_number}_{month}_{year}_*.pdf"
    matches = sorted(upload_dir.glob(pattern))
    if matches:
        return matches[-1]
    return None
