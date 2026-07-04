from typing import List

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile

from src.schemas.weekly_submission_pdf import WeeklySubmissionPdfOut
from src.services.weekly_submission_pdf_service import WeeklySubmissionPdfService

router = APIRouter()
service = WeeklySubmissionPdfService()


@router.get("/month", response_model=List[WeeklySubmissionPdfOut])
def list_submission_pdfs_by_month(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000, le=2100),
):
    try:
        return service.list_by_month(month, year)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al listar PDFs de formularios.",
        )


@router.get("/member/{member_id}/week", response_model=WeeklySubmissionPdfOut)
def get_submission_pdf_by_week(
    member_id: int,
    week: int = Query(..., ge=1, le=4),
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000, le=2100),
):
    try:
        return service.get_by_week(member_id, week, month, year)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al obtener el PDF del formulario.",
        )


@router.post("/member/{member_id}/week", response_model=WeeklySubmissionPdfOut, status_code=201)
async def upload_submission_pdf(
    member_id: int,
    week: int = Query(..., ge=1, le=4),
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000, le=2100),
    file: UploadFile = File(...),
):
    try:
        return await service.upsert_for_week(member_id, week, month, year, file)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al subir el PDF del formulario.",
        )


@router.put("/member/{member_id}/week", response_model=WeeklySubmissionPdfOut)
async def replace_submission_pdf(
    member_id: int,
    week: int = Query(..., ge=1, le=4),
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000, le=2100),
    file: UploadFile = File(...),
):
    try:
        return await service.upsert_for_week(member_id, week, month, year, file)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al reemplazar el PDF del formulario.",
        )


@router.delete("/member/{member_id}/week", status_code=204)
def delete_submission_pdf(
    member_id: int,
    week: int = Query(..., ge=1, le=4),
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000, le=2100),
):
    try:
        service.delete_for_week(member_id, week, month, year)
        return Response(status_code=204)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al eliminar el PDF del formulario.",
        )
