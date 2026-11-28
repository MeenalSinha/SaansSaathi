"""Domain contracts and schemas for Phase 9: SaansSaathi GenAI Advisor."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

STANDARD_MEDICAL_DISCLAIMER = (
    "SaansSaathi provides environmental air quality intelligence and general exposure "
    "reduction guidance, not medical diagnosis, treatment, or prescription. "
    "Consult a qualified healthcare professional for respiratory health symptoms or medical advice."
)


class SafetyCategory(StrEnum):
    general_environmental_guidance = "general_environmental_guidance"
    needs_more_context = "needs_more_context"
    medical_boundary = "medical_boundary"
    unsupported_request = "unsupported_request"
    service_unavailable = "service_unavailable"


class AssistantMessagePayload(BaseModel):
    """Payload strictly conforming to assistant_response.schema.json with rich extensions."""

    model_config = ConfigDict(extra="ignore")

    answer: str = Field(min_length=1, max_length=5000)
    headline: str | None = None
    source_refs: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    follow_up_needed: bool = False
    follow_up_question: str | None = Field(default=None, max_length=500)
    safety_category: SafetyCategory = SafetyCategory.general_environmental_guidance
    tool_calls_executed: list[str] = Field(default_factory=list)
    medical_disclaimer: str = STANDARD_MEDICAL_DISCLAIMER


class ConversationDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    household_id: str
    title: str
    created_at: datetime
    updated_at: datetime


class MessageDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    conversation_id: str
    role: str
    content: str
    structured_payload: AssistantMessagePayload | None = None
    created_at: datetime


class CreateMessageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    prompt: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None
    household_id: str | None = None


class AssistantMessageResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    conversation: ConversationDomain
    user_message: MessageDomain
    assistant_message: MessageDomain
    structured_payload: AssistantMessagePayload
