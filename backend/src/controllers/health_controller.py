from fastapi import APIRouter

from src import schemas

router = APIRouter()


@router.get("/health", response_model=schemas.HealthResponse)
def health():
    return schemas.HealthResponse(status="ok")
