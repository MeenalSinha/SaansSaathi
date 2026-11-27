"""Write the OpenAPI document to stdout; used to generate frontend API types."""

from __future__ import annotations

import json
import logging

from app.core.config import Settings
from app.main import create_app

if __name__ == "__main__":
    logging.disable(logging.CRITICAL)
    app = create_app(Settings(app_env="test", cors_allowed_origins=["https://frontend.invalid"]))
    print(json.dumps(app.openapi(), indent=2, sort_keys=True))
