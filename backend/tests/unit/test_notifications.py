from datetime import date, datetime, time
from uuid import uuid4

import pytest
from app.domain.notifications.contracts import (
    NotificationChannel,
    NotificationEventDomain,
    NotificationEventType,
    NotificationSeverity,
    WeeklyReportDomain,
)
from app.services.notification_service import NotificationService
from pydantic import ValidationError


def test_quiet_hours_calculation_with_overnight_wrap() -> None:
    start = time(22, 0)
    end = time(7, 0)

    # Late night (inside quiet hours)
    assert NotificationService.is_in_quiet_hours(time(22, 30), start, end) is True
    assert NotificationService.is_in_quiet_hours(time(23, 59), start, end) is True
    assert NotificationService.is_in_quiet_hours(time(0, 30), start, end) is True
    assert NotificationService.is_in_quiet_hours(time(6, 45), start, end) is True

    # Daytime (outside quiet hours)
    assert NotificationService.is_in_quiet_hours(time(7, 1), start, end) is False
    assert NotificationService.is_in_quiet_hours(time(12, 0), start, end) is False
    assert NotificationService.is_in_quiet_hours(time(21, 59), start, end) is False


def test_quiet_hours_calculation_same_day() -> None:
    start = time(13, 0)
    end = time(15, 0)

    assert NotificationService.is_in_quiet_hours(time(14, 0), start, end) is True
    assert NotificationService.is_in_quiet_hours(time(12, 59), start, end) is False
    assert NotificationService.is_in_quiet_hours(time(15, 1), start, end) is False


def test_notification_contracts_validation() -> None:
    hid = uuid4()
    eid = uuid4()

    # Valid event domain
    event = NotificationEventDomain(
        id=eid,
        household_id=hid,
        channel=NotificationChannel.IN_APP,
        event_type=NotificationEventType.SEVERE_SPIKE,
        title="Severe Particulate Spike Observed",
        body="Ground monitor detected PM2.5 exceeding 250 µg/m³; seal windows and activate purifiers.",
        severity=NotificationSeverity.CRITICAL,
        read=False,
        created_at=datetime.now(),
    )
    assert event.severity == NotificationSeverity.CRITICAL
    assert event.read is False

    # Short title fails
    with pytest.raises(ValidationError):
        NotificationEventDomain(
            id=eid,
            household_id=hid,
            channel=NotificationChannel.IN_APP,
            event_type=NotificationEventType.SEVERE_SPIKE,
            title="No",  # min 3 chars
            body="Valid description body.",
            created_at=datetime.now(),
        )


def test_weekly_report_domain() -> None:
    rid = uuid4()
    hid = uuid4()
    rep = WeeklyReportDomain(
        id=rid,
        household_id=hid,
        week_start_date=date(2026, 11, 21),
        week_end_date=date(2026, 11, 27),
        summary_metrics={"daily_plans_optimized": 5, "monitored_days": 7},
        highlights=["Optimized 5 daily plans to avoid morning inversions."],
        created_at=datetime.now(),
    )
    assert rep.week_start_date == date(2026, 11, 21)
    assert rep.summary_metrics["daily_plans_optimized"] == 5
