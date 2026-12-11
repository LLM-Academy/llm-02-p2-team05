from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    """서버가 켜져 있는지 확인합니다."""
    return {"status": "ok"}
