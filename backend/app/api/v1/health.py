from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.auth.deps import public
from app.core.errors import error_body
from app.core.ratelimit import exempt
from app.db.client import ping

router = APIRouter(tags=["health"], dependencies=[Depends(public)])


@router.get("/health")
@exempt  # uptime monitors and the container health check poll it
async def health() -> dict[str, str]:
    """Liveness: the process is up."""
    return {"status": "ok"}


@router.get("/health/ready", response_model=None)
@exempt
async def ready() -> dict[str, str] | JSONResponse:
    """Readiness: the database answers a ping."""
    if await ping():
        return {"status": "ok", "db": "ok"}
    return JSONResponse(error_body("DB_UNAVAILABLE", "Database is not reachable."), status_code=503)
