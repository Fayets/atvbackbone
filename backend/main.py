from contextlib import asynccontextmanager
from pathlib import Path

from decouple import config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.controllers.agent_controller import router as agent_router
from src.controllers.auth_controller import router as auth_router
from src.controllers.claude_controller import router as claude_router
from src.controllers.form_templates_controller import router as form_templates_router
from src.controllers.health_controller import router as health_router
from src.controllers.members_controller import router as members_router
from src.controllers.role_documents_controller import router as role_documents_router
from src.controllers.settings_controller import router as settings_router
from src.controllers.weekly_submission_pdfs_controller import router as weekly_submission_pdfs_router
from src.controllers.weekly_submissions_controller import router as weekly_submissions_router
from src.db import init_db
from src.storage import ensure_role_documents_dir, ensure_weekly_submission_pdfs_dir


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    ensure_role_documents_dir()
    ensure_weekly_submission_pdfs_dir()
    yield


app = FastAPI(title="ATVForms API", lifespan=lifespan)

cors_origins = [
    origin.strip()
    for origin in config(
        "CORS_ORIGINS",
        default="http://localhost:5173,https://backbone.atvos.io",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

role_docs_dir = ensure_role_documents_dir()
app.mount(
    "/api/files/role-documents",
    StaticFiles(directory=str(role_docs_dir)),
    name="role-documents",
)

weekly_pdfs_dir = ensure_weekly_submission_pdfs_dir()
app.mount(
    "/api/files/weekly-submission-pdfs",
    StaticFiles(directory=str(weekly_pdfs_dir)),
    name="weekly-submission-pdfs",
)

app.include_router(health_router, prefix="/api")
app.include_router(auth_router)
app.include_router(agent_router, prefix="/api")
app.include_router(members_router, prefix="/api/members")
app.include_router(form_templates_router, prefix="/api/forms")
app.include_router(weekly_submissions_router, prefix="/api/submissions")
app.include_router(role_documents_router, prefix="/api/role-documents")
app.include_router(weekly_submission_pdfs_router, prefix="/api/submission-pdfs")
app.include_router(settings_router, prefix="/api/settings")
app.include_router(claude_router, prefix="/api")
