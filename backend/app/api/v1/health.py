from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.auth.deps import public
from app.core.errors import error_body
from app.db.client import ping

router = APIRouter(tags=["health"], dependencies=[Depends(public)])


@router.get("/health")
async def health() -> dict[str, str]:
    """Liveness: the process is up."""
    return {"status": "ok"}


@router.get("/health/ready", response_model=None)
async def ready() -> dict[str, str] | JSONResponse:
    """Readiness: the database answers a ping."""
    if await ping():
        return {"status": "ok", "db": "ok"}
    return JSONResponse(error_body("DB_UNAVAILABLE", "Database is not reachable."), status_code=503)
