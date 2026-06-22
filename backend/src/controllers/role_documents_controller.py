from typing import List

from fastapi import APIRouter, File, HTTPException, Response, UploadFile

from src.schemas.role_document import RoleDocumentOut
from src.services.role_document_service import DocumentService

router = APIRouter()
service = DocumentService()


@router.get("/", response_model=List[RoleDocumentOut])
def list_role_documents():
    try:
        return service.list_role_documents()
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al listar documentos de rol.",
        )


@router.get("/member/{member_id}", response_model=RoleDocumentOut)
def get_role_document(member_id: int):
    try:
        return service.get_by_member_id(member_id)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al obtener el documento de rol.",
        )


@router.post("/member/{member_id}", response_model=RoleDocumentOut, status_code=201)
async def upload_role_document(member_id: int, file: UploadFile = File(...)):
    try:
        return await service.upsert_for_member(member_id, file)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al subir el documento de rol.",
        )


@router.put("/member/{member_id}", response_model=RoleDocumentOut)
async def replace_role_document(member_id: int, file: UploadFile = File(...)):
    try:
        return await service.upsert_for_member(member_id, file)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al reemplazar el documento de rol.",
        )


@router.delete("/member/{member_id}", status_code=204)
def delete_role_document(member_id: int):
    try:
        service.delete_for_member(member_id)
        return Response(status_code=204)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al eliminar el documento de rol.",
        )
