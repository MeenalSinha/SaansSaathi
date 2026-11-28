from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from app.domain.planner.contracts import (
    ActionStatus,
    CreatePlanRequest,
    UpdateActivityStatusRequest,
)


def test_update_activity_validation() -> None:
    tz = ZoneInfo("Asia/Kolkata")
    now = datetime.now(tz)

    # Valid accept update
    req_accept = UpdateActivityStatusRequest(action_status=ActionStatus.accepted)
    assert req_accept.action_status == ActionStatus.accepted

    # Valid reschedule update
    req_resched = UpdateActivityStatusRequest(
        action_status=ActionStatus.rescheduled,
        suggested_start=now + timedelta(hours=1),
        suggested_end=now + timedelta(hours=2),
    )
    assert req_resched.action_status == ActionStatus.rescheduled
    assert req_resched.suggested_start is not None
    assert req_resched.suggested_end is not None

    # Invalid: rescheduling without times raises ValueError
    with pytest.raises(ValueError, match="suggested_start and suggested_end are required"):
        UpdateActivityStatusRequest(action_status=ActionStatus.rescheduled)

    # Invalid: end before start raises ValueError
    with pytest.raises(ValueError, match="suggested_end cannot be earlier"):
        UpdateActivityStatusRequest(
            action_status=ActionStatus.rescheduled,
            suggested_start=now + timedelta(hours=2),
            suggested_end=now + timedelta(hours=1),
        )


def test_create_plan_request_contract() -> None:
    target_date = date(2026, 11, 28)
    req = CreatePlanRequest(plan_date=target_date)
    assert req.plan_date == target_date
    assert req.household_id is None
