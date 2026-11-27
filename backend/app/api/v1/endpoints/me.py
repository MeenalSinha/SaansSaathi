from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel

from app.api.deps import CurrentUser, get_account_service
from app.schemas.common import Envelope, envelope
from app.schemas.meta import MeOut
from app.services.account import AccountService

router = APIRouter(tags=["account"])


class AccountDeleteRequest(BaseModel):
    confirm: Literal[True]


@router.get("/me", response_model=Envelope[MeOut], summary="Verified identity of the caller")
async def me(user: CurrentUser) -> Envelope[MeOut]:
    return envelope(MeOut(id=str(user.id), email=user.email))


@router.post(
    "/account/delete",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete the caller's account (requires server-side admin configuration)",
)
async def delete_account(
    body: AccountDeleteRequest,
    user: CurrentUser,
    service: Annotated[AccountService, Depends(get_account_service)],
) -> Response:
    await service.delete_account(user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
