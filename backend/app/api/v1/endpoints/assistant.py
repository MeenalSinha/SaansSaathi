"""FastAPI endpoint routes for Phase 9: SaansSaathi GenAI Advisor."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import AssistantServiceDep, get_current_user
from app.core.security import AuthenticatedUser
from app.domain.assistant.contracts import (
    AssistantMessageResponse,
    ConversationDomain,
    CreateMessageRequest,
    MessageDomain,
)

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/messages", response_model=AssistantMessageResponse, status_code=status.HTTP_200_OK)
async def send_message(
    body: CreateMessageRequest,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: AssistantServiceDep,
) -> AssistantMessageResponse:
    """Send a user query to the SaansSaathi Advisor and receive structured guidance."""
    return await service.process_prompt(user, body)


@router.get("/conversations", response_model=list[ConversationDomain])
async def list_conversations(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: AssistantServiceDep,
    household_id: Annotated[str | None, Query()] = None,
) -> list[ConversationDomain]:
    """List historical advisory conversations for a household."""
    return await service.list_conversations(user, household_id)


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessageDomain],
)
async def get_conversation_messages(
    conversation_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: AssistantServiceDep,
) -> list[MessageDomain]:
    """Retrieve message history for an advisory conversation."""
    return await service.get_conversation_messages(user, conversation_id)


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_conversation(
    conversation_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: AssistantServiceDep,
) -> None:
    """Delete an advisory conversation and its message history."""
    await service.delete_conversation(user, conversation_id)
