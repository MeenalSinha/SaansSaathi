from __future__ import annotations

import hashlib
import json
import logging
from pathlib import Path
from typing import Any

import yaml

from app.schemas.recommendations import RecommendationItem

logger = logging.getLogger("app.services.decision_engine")

RULES_DIR = Path(__file__).resolve().parent.parent / "config" / "recommendation_rules"


class DecisionEngine:
    def __init__(self, rules_dir: Path | None = None) -> None:
        self._rules_dir = rules_dir or RULES_DIR
        self._rules: list[dict[str, Any]] = []
        self._load_rules()

    def _load_rules(self) -> None:
        self._rules = []
        if not self._rules_dir.exists():
            logger.warning("Recommendation rules directory not found: %s", self._rules_dir)
            return

        for path in sorted(self._rules_dir.glob("*.yaml")) + sorted(self._rules_dir.glob("*.yml")):
            try:
                with path.open("r", encoding="utf-8") as f:
                    data = yaml.safe_load(f)
                    if isinstance(data, dict) and "rule_id" in data:
                        self._rules.append(data)
            except Exception:
                logger.error("Failed to load recommendation rule file: %s", path, exc_info=True)

        self._rules.sort(key=lambda r: int(r.get("priority", 0)), reverse=True)
        logger.info("Loaded %d recommendation rules from %s", len(self._rules), self._rules_dir)

    @property
    def rules(self) -> list[dict[str, Any]]:
        return list(self._rules)

    @staticmethod
    def compute_context_hash(context: dict[str, Any]) -> str:
        serialized = json.dumps(context, sort_keys=True, default=str)
        return hashlib.sha256(serialized.encode("utf-8")).hexdigest()

    def evaluate(self, context: dict[str, Any]) -> tuple[list[RecommendationItem], str, int, int]:
        context_hash = self.compute_context_hash(context)
        aqi = context.get("aqi")
        pm2_5 = context.get("pm2_5")
        has_children = bool(context.get("has_children", False))
        has_older_adults = bool(context.get("has_older_adults", False))
        is_vulnerable = (
            has_children or has_older_adults or bool(context.get("is_vulnerable", False))
        )
        has_commute = bool(context.get("has_commute", False))
        activity_flags = set(context.get("activity_flags") or [])

        matched: list[RecommendationItem] = []
        evaluated_count = len(self._rules)

        for rule in self._rules:
            conditions = rule.get("conditions") or {}
            rec = rule.get("recommendation") or {}

            # 1. AQI lower bound check
            min_aqi = conditions.get("min_aqi")
            if min_aqi is not None and (aqi is None or aqi < min_aqi):
                continue

            # 2. AQI upper bound check
            max_aqi = conditions.get("max_aqi")
            if max_aqi is not None and (aqi is None or aqi > max_aqi):
                continue

            # 3. PM2.5 lower bound check
            min_pm2_5 = conditions.get("min_pm2_5")
            if min_pm2_5 is not None and (pm2_5 is None or pm2_5 < min_pm2_5):
                continue

            # 4. Household Vulnerability check
            if conditions.get("requires_vulnerable") and not is_vulnerable:
                continue
            if conditions.get("requires_children") and not has_children:
                continue
            if conditions.get("requires_older_adults") and not has_older_adults:
                continue

            # 5. Commute requirement
            if conditions.get("requires_commute") and not has_commute:
                continue

            # 6. Specific Activity Flags (any match required if list provided)
            rule_activities = conditions.get("activity_flags")
            if rule_activities and not any(act in activity_flags for act in rule_activities):
                continue

            # Match confirmed
            matched.append(
                RecommendationItem(
                    rule_id=str(rule.get("rule_id")),
                    version=str(rule.get("version", "1.0.0")),
                    title=str(rule.get("title", "")),
                    category=str(rule.get("category", "general")),
                    priority=int(rule.get("priority", 50)),
                    urgency=str(rec.get("urgency", "moderate")),
                    headline=str(rec.get("headline", "")),
                    description=str(rec.get("description", "")),
                    actionable_steps=list(rec.get("actionable_steps") or []),
                    evidence_sources=list(rec.get("evidence_sources") or []),
                    limitations=rec.get("limitations"),
                )
            )

        return matched, context_hash, evaluated_count, len(matched)
