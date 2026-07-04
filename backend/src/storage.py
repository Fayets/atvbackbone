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
