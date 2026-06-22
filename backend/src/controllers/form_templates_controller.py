from typing import List

from fastapi import APIRouter, HTTPException

from src.schemas.form_template import FormTemplateOut, FormTemplateUpdate
from src.services.form_template_service import FormTemplateService

router = APIRouter()
service = FormTemplateService()


@router.get("/", response_model=List[FormTemplateOut])
def get_all_templates():
    try:
        return service.get_all_templates()
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al listar formularios.",
        )


@router.get("/member/{member_id}", response_model=FormTemplateOut)
def get_template_by_member(member_id: int):
    try:
        return service.get_template_by_member_id(member_id)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al obtener el formulario.",
        )


@router.put("/{template_id}", response_model=FormTemplateOut)
def update_template(template_id: int, data: FormTemplateUpdate):
    try:
        return service.update_template(template_id, data)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al actualizar el formulario.",
        )
