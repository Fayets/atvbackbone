from typing import List

from fastapi import APIRouter, HTTPException, Response

from src.schemas.member import MemberCreate, MemberOut, MemberUpdate
from src.services.member_service import MemberService

router = APIRouter()
service = MemberService()


@router.get("/", response_model=List[MemberOut])
def get_members():
    try:
        return service.get_all_members()
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al listar integrantes.")


@router.get("/{member_id}", response_model=MemberOut)
def get_member(member_id: int):
    try:
        return service.get_member_by_id(member_id)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al obtener el integrante.")


@router.post("/", response_model=MemberOut, status_code=201)
def create_member(data: MemberCreate):
    try:
        return service.create_member(data)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al crear el integrante.")


@router.put("/{member_id}", response_model=MemberOut)
def update_member(member_id: int, data: MemberUpdate):
    try:
        return service.update_member(member_id, data)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al actualizar el integrante.")


@router.delete("/{member_id}", status_code=204)
def delete_member(member_id: int):
    try:
        service.delete_member(member_id)
        return Response(status_code=204)
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(status_code=500, detail="Error inesperado al eliminar el integrante.")
