from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ROLE_DOCUMENTS_DIR = BACKEND_ROOT / "uploads" / "role_documents"

MAX_ROLE_DOC_BYTES = 20 * 1024 * 1024

ALLOWED_ROLE_DOC_CONTENT_TYPES = frozenset({
    "text/html",
    "application/xhtml+xml",
    "application/pdf",
    "application/x-pdf",
})

ALLOWED_ROLE_DOC_EXTENSIONS = (".html", ".htm", ".pdf")


def ensure_role_documents_dir() -> Path:
    ROLE_DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    return ROLE_DOCUMENTS_DIR
