import json
import logging

from app.core.logging import JsonFormatter, request_id_ctx


def test_json_logs_include_request_id_and_extras() -> None:
    token = request_id_ctx.set("req-12345678")
    try:
        record = logging.LogRecord("t", logging.INFO, "f", 1, "hello %s", ("w",), None)
        record.household_id = "abc"
        payload = json.loads(JsonFormatter().format(record))
    finally:
        request_id_ctx.reset(token)
    assert payload["message"] == "hello w"
    assert payload["request_id"] == "req-12345678" and payload["household_id"] == "abc"
