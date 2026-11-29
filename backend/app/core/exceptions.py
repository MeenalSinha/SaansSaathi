"""Application error types and centralised handlers.

Handlers never leak internal exception text, stack traces, or upstream payloads.
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import request_id_ctx

logger = logging.getLogger("app.errors")


class AppError(Exception):
    """Base application exception for all domain and service errors."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    code: str = "internal_error"
    message: str = "An unexpected error occurred."

    def __init__(self, message: str | None = None, *, details: Any = None) -> None:
        super().__init__(message or self.message)
        self.message = message or self.message
        self.details = details


class AuthenticationError(AppError):
    """Raised when authentication credentials are required, invalid, or expired."""

    status_code: int = status.HTTP_401_UNAUTHORIZED
    code: str = "unauthenticated"
    message: str = "Authentication is required."


class AuthorizationError(AppError):
    """Raised when an authenticated caller lacks permissions for the action."""

    status_code: int = status.HTTP_403_FORBIDDEN
    code: str = "forbidden"
    message: str = "You do not have permission to perform this action."


class NotFoundError(AppError):
    """Raised when the requested domain entity or resource does not exist."""

    status_code: int = status.HTTP_404_NOT_FOUND
    code: str = "not_found"
    message: str = "The requested resource was not found."


class ConflictError(AppError):
    """Raised when a state conflict or duplicate unique key is detected."""

    status_code: int = status.HTTP_409_CONFLICT
    code: str = "conflict"
    message: str = "The request conflicts with the current state of the resource."


class ValidationFailedError(AppError):
    """Raised when domain-level invariant validation fails."""

    status_code: int = status.HTTP_422_UNPROCESSABLE_CONTENT
    code: str = "validation_error"
    message: str = "The request data is invalid."


class RateLimitedError(AppError):
    """Raised when rate limits are exceeded."""

    status_code: int = status.HTTP_429_TOO_MANY_REQUESTS
    code: str = "rate_limited"
    message: str = "Too many requests. Please wait a moment and try again."


class ServiceUnavailableError(AppError):
    """Raised when an essential internal or external capability is down."""

    status_code: int = status.HTTP_503_SERVICE_UNAVAILABLE
    code: str = "service_unavailable"
    message: str = "A required service is currently unavailable."


class NotConfiguredError(ServiceUnavailableError):
    """Raised when a feature lacks mandatory backend configuration."""

    code: str = "not_configured"
    message: str = "This capability has not been configured on the server."


class UpstreamError(AppError):
    """Raised when an external dependency returns an unexpected error."""

    status_code: int = status.HTTP_502_BAD_GATEWAY
    code: str = "upstream_error"
    message: str = "An upstream provider returned an unexpected response."


class UpstreamTimeoutError(AppError):
    """Raised when an external upstream call times out."""

    status_code: int = status.HTTP_504_GATEWAY_TIMEOUT
    code: str = "upstream_timeout"
    message: str = "An upstream provider did not respond in time."


def error_body(code: str, message: str, details: Any = None) -> dict[str, Any]:
    """Format a consistent JSON error envelope conforming to the API specification."""
    body: dict[str, Any] = {
        "error": {"code": code, "message": message, "request_id": request_id_ctx.get()}
    }
    if details is not None:
        body["error"]["details"] = details
    return body


def register_exception_handlers(app: FastAPI) -> None:
    """Register uniform FastAPI exception handlers that protect against data leakage."""

    @app.exception_handler(AppError)
    async def _app_error(_: Request, exc: AppError) -> JSONResponse:
        headers = (
            {"WWW-Authenticate": "Bearer"}
            if exc.status_code == status.HTTP_401_UNAUTHORIZED
            else None
        )
        return JSONResponse(
            error_body(exc.code, exc.message, exc.details), exc.status_code, headers=headers
        )

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        details = [
            {"field": ".".join(str(p) for p in err["loc"] if p != "body"), "message": err["msg"]}
            for err in exc.errors()
        ]
        return JSONResponse(
            error_body("validation_error", "The request data is invalid.", details),
            status.HTTP_422_UNPROCESSABLE_CONTENT,
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = "not_found" if exc.status_code == status.HTTP_404_NOT_FOUND else "http_error"
        return JSONResponse(error_body(code, str(exc.detail)), exc.status_code)

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception) -> JSONResponse:
        logger.error("unhandled exception", exc_info=exc)
        return JSONResponse(
            error_body("internal_error", AppError.message),
            status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
