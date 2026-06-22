from typing import List

from fastapi import APIRouter, HTTPException, Query, Response

from src.schemas.weekly_submission import SubmissionCreate, SubmissionOut, SubmissionUpdate
from src.services.weekly_submission_service import WeeklySubmissionService

router = APIRouter()
service = WeeklySubmissionService()


@router.post("/", response_model=SubmissionOut, status_code=201)
def create_submission(data: SubmissionCreate):
    try:
        return service.create_submission(data)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al guardar el formulario.",
        )


@router.get("/month", response_model=List[SubmissionOut])
def get_by_month(month: int = Query(...), year: int = Query(...)):
    try:
        return service.get_all_submissions_by_month(month, year)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al listar envíos del mes.",
        )


@router.get("/member/{member_id}", response_model=List[SubmissionOut])
def get_by_member(member_id: int):
    try:
        return service.get_submissions_by_member(member_id)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al listar envíos del integrante.",
        )


@router.get("/member/{member_id}/week", response_model=SubmissionOut)
def get_by_week(
    member_id: int,
    week: int = Query(...),
    month: int = Query(...),
    year: int = Query(...),
):
    try:
        return service.get_submission_by_week(member_id, week, month, year)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al obtener el envío de la semana.",
        )


@router.put("/member/{member_id}/week", response_model=SubmissionOut)
def update_by_week(
    member_id: int,
    data: SubmissionUpdate,
    week: int = Query(...),
    month: int = Query(...),
    year: int = Query(...),
):
    try:
        return service.update_submission_by_week(member_id, week, month, year, data)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al actualizar el formulario.",
        )


@router.delete("/member/{member_id}/week", status_code=204)
def delete_by_week(
    member_id: int,
    week: int = Query(...),
    month: int = Query(...),
    year: int = Query(...),
):
    try:
        service.delete_submission_by_week(member_id, week, month, year)
        return Response(status_code=204)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al eliminar el envío de la semana.",
        )
