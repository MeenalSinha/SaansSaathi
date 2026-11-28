import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InitiativesList } from "./initiatives-list";
import { ModerationQueueView } from "./moderation-view";
import { ReportFormModal } from "./report-form";
import type { CommunityInitiativeDomain, CommunityReportDomain } from "@/lib/api/types";

const mockInitiative: CommunityInitiativeDomain = {
  id: "init-1",
  group_id: "grp-1",
  title: "Anti-Idling School Gate Campaign",
  description: "Volunteers encourage parents and school buses to switch off idling engines.",
  target_date: "2026-12-05",
  status: "upcoming",
  action_type: "anti_idling",
  created_at: "2026-11-28T05:00:00+05:30",
  pledge_count: 24,
  user_pledged: false,
};

const mockReport: CommunityReportDomain = {
  id: "rep-1",
  group_id: "grp-1",
  user_id: "user-1",
  category: "waste_burning",
  coarse_locality: "Near Sector 62 Commercial Intersection",
  description: "Continuous roadside garbage burning with heavy plastic fumes.",
  status: "pending_review",
  severity: "high",
  created_at: "2026-11-28T06:00:00+05:30",
  updated_at: "2026-11-28T06:00:00+05:30",
};

describe("Community Components", () => {
  it("renders initiatives and triggers pledge callback", () => {
    const onPledge = vi.fn();
    render(
      <InitiativesList
        initiatives={[mockInitiative]}
        onPledge={onPledge}
        isModeratorOrAdmin={false}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Anti-Idling School Gate Campaign" }),
    ).toBeInTheDocument();
    expect(screen.getByText("24 Households Pledged")).toBeInTheDocument();

    const pledgeBtn = screen.getByRole("button", { name: /Pledge Support/i });
    fireEvent.click(pledgeBtn);
    expect(onPledge).toHaveBeenCalledWith("init-1");
  });

  it("renders report modal with privacy warning and handles form submit", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<ReportFormModal groupId="grp-1" isOpen={true} onClose={onClose} onSubmit={onSubmit} />);

    expect(screen.getByText("Report Pollution Source")).toBeInTheDocument();
    expect(screen.getByText(/Do not include house numbers/i)).toBeInTheDocument();

    const localityInput = screen.getByPlaceholderText(/Near Anand Vihar ISBT/i);
    const descInput = screen.getByPlaceholderText(/Describe the visible smoke/i);

    fireEvent.change(localityInput, { target: { value: "Near Anand Vihar Metro Pillar 42" } });
    fireEvent.change(descInput, {
      target: { value: "Heavy open burning of cardboard boxes and plastic bags on roadside." },
    });

    const submitBtn = screen.getByRole("button", { name: /Submit Report/i });
    fireEvent.click(submitBtn);

    expect(onSubmit).toHaveBeenCalledWith({
      group_id: "grp-1",
      category: "waste_burning",
      coarse_locality: "Near Anand Vihar Metro Pillar 42",
      description: "Heavy open burning of cardboard boxes and plastic bags on roadside.",
      severity: "medium",
    });
  });

  it("renders moderation queue and handles report approval", () => {
    const onModerate = vi.fn().mockResolvedValue(undefined);
    render(<ModerationQueueView pendingReports={[mockReport]} onModerate={onModerate} />);

    expect(screen.getByText("Community Moderation Queue")).toBeInTheDocument();
    expect(screen.getByText(/Near Sector 62 Commercial Intersection/i)).toBeInTheDocument();

    const approveBtn = screen.getByRole("button", { name: /Approve Report/i });
    fireEvent.click(approveBtn);
    expect(onModerate).toHaveBeenCalledWith("rep-1", { action: "approve" });
  });
});
