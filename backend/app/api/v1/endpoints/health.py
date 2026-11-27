from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.api.deps import HttpClientDep, SettingsDep
from app.schemas.common import Envelope, envelope
from app.schemas.meta import LiveOut, ReadyOut
from app.services.health import check_readiness

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live", response_model=Envelope[LiveOut], summary="Process liveness")
async def live(settings: SettingsDep) -> Envelope[LiveOut]:
    return envelope(LiveOut(status="ok", service=settings.app_name, environment=settings.app_env))


@router.get(
    "/ready",
    response_model=Envelope[ReadyOut],
    responses={503: {"model": Envelope[ReadyOut]}},
    summary="Dependency readiness",
)
async def ready(settings: SettingsDep, client: HttpClientDep) -> JSONResponse:
    report, is_ready = await check_readiness(settings, client)
    body = envelope(report).model_dump(mode="json")
    return JSONResponse(body, status_code=200 if is_ready else 503)
