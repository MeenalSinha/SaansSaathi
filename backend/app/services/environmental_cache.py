"""Configurable in-memory cache for environmental and weather provider data.

Key features:
- Keys by provider, rounded coordinates, and query kind.
- Enforces TTLs per data type.
- Calculates data freshness and stale flags.
"""

from __future__ import annotations

import time
from typing import Any, TypeVar

T = TypeVar("T")


class CacheEntry:
    __slots__ = ("cached_at", "ttl_seconds", "value")

    def __init__(self, value: Any, ttl_seconds: float) -> None:
        self.value = value
        self.cached_at = time.monotonic()
        self.ttl_seconds = ttl_seconds

    def is_expired(self) -> bool:
        return (time.monotonic() - self.cached_at) > self.ttl_seconds

    def age_seconds(self) -> float:
        return time.monotonic() - self.cached_at


class EnvironmentalCache:
    def __init__(self) -> None:
        self._entries: dict[str, CacheEntry] = {}

    def get(self, key: str) -> Any | None:
        entry = self._entries.get(key)
        if entry is None:
            return None
        if entry.is_expired():
            del self._entries[key]
            return None
        return entry.value

    def set(self, key: str, value: Any, ttl_seconds: float) -> None:
        self._entries[key] = CacheEntry(value, ttl_seconds)

    def clear(self) -> None:
        self._entries.clear()

    @staticmethod
    def make_key(provider: str, latitude: float, longitude: float, extra: str = "") -> str:
        return f"{provider}:{latitude:.2f}:{longitude:.2f}:{extra}"
