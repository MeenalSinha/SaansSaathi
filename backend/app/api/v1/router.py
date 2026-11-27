from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    environment,
    health,
    households,
    locations,
    me,
    meta,
    recommendations,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(meta.router)
api_router.include_router(me.router)
api_router.include_router(locations.router)
api_router.include_router(households.router)
api_router.include_router(environment.router)
api_router.include_router(recommendations.router)
