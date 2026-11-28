from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    assistant,
    community,
    environment,
    family,
    health,
    households,
    impact,
    indoor,
    locations,
    me,
    meta,
    notifications,
    plans,
    privacy,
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
api_router.include_router(plans.router)
api_router.include_router(indoor.router)
api_router.include_router(assistant.router)
api_router.include_router(impact.router)
api_router.include_router(family.router)
api_router.include_router(community.router)
api_router.include_router(notifications.router)
api_router.include_router(privacy.router)
