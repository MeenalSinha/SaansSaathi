from __future__ import annotations

from typing import Generic, TypeVar

from pydantic import BaseModel

from app.core.logging import request_id_ctx

T = TypeVar("T")


class Meta(BaseModel):
    request_id: str | None = None


class Envelope(BaseModel, Generic[T]):  # noqa: UP046 - explicit Generic keeps OpenAPI names stable
    data: T
    meta: Meta


def envelope[T](data: T) -> Envelope[T]:
    return Envelope[T](data=data, meta=Meta(request_id=request_id_ctx.get()))
