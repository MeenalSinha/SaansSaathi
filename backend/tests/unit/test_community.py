from datetime import date, datetime
from uuid import uuid4

import pytest
from app.domain.community.contracts import (
    CommunityInitiativeDomain,
    CreateReportRequest,
    InitiativeActionType,
    InitiativeStatus,
    ModerateReportRequest,
    ReportCategory,
    ReportSeverity,
)
from app.services.community_service import PRECISE_ADDRESS_PATTERN
from pydantic import ValidationError


def test_coarse_address_pattern_detects_precise_addresses() -> None:
    # Must match residential / door identifiers
    assert PRECISE_ADDRESS_PATTERN.search("Flat no 204, Tower B, Anand Vihar") is not None
    assert PRECISE_ADDRESS_PATTERN.search("House # 12, Sector 15") is not None
    assert PRECISE_ADDRESS_PATTERN.search("Apt 4B near metro") is not None
    assert PRECISE_ADDRESS_PATTERN.search("Door no 42, Main road") is not None

    # Must NOT match general coarse localities
    assert PRECISE_ADDRESS_PATTERN.search("Near Anand Vihar ISBT & Flyover Construction") is None
    assert PRECISE_ADDRESS_PATTERN.search("Sector 62 Commercial Belt, Noida") is None
    assert PRECISE_ADDRESS_PATTERN.search("Opposite City Center Metro Station") is None


def test_create_report_request_validation() -> None:
    group_id = uuid4()

    # Valid report request
    req = CreateReportRequest(
        group_id=group_id,
        category=ReportCategory.WASTE_BURNING,
        coarse_locality="Near Ghazipur Border Flyover",
        description="Visible open burning of municipal waste causing heavy ground plume.",
        severity=ReportSeverity.HIGH,
    )
    assert req.category == ReportCategory.WASTE_BURNING
    assert req.severity == ReportSeverity.HIGH

    # Short description fails
    with pytest.raises(ValidationError):
        CreateReportRequest(
            group_id=group_id,
            category=ReportCategory.SMOKE_PLUME,
            coarse_locality="Sector 18",
            description="Too short",  # min 10 chars
        )


def test_moderate_report_request_validation() -> None:
    # Valid actions
    valid = ModerateReportRequest(action="approve", reason="Verified ground plume.")
    assert valid.action == "approve"

    valid_reject = ModerateReportRequest(action="reject", reason="Duplicate submission.")
    assert valid_reject.action == "reject"

    # Invalid action
    with pytest.raises(ValidationError):
        ModerateReportRequest(action="delete")


def test_community_initiative_domain() -> None:
    init_id = uuid4()
    group_id = uuid4()
    init = CommunityInitiativeDomain(
        id=init_id,
        group_id=group_id,
        title="Anti-Idling School Zone Campaign",
        description="Community volunteer drive reminding drivers to switch off engines during school drop-offs.",
        target_date=date(2026, 12, 1),
        status=InitiativeStatus.ACTIVE,
        action_type=InitiativeActionType.ANTI_IDLING,
        created_at=datetime.now(),
        pledge_count=42,
        user_pledged=True,
    )
    assert init.title == "Anti-Idling School Zone Campaign"
    assert init.pledge_count == 42
    assert init.user_pledged is True
