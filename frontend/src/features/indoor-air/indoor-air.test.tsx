import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CADRCalculator } from "./cadr-calculator";
import { SourceControlList } from "./source-control-list";
import type { SourceControlGuidance } from "@/lib/api/types";

describe("CADRCalculator", () => {
  it("calculates room volume and required CADR correctly for standard 4m x 3.5m x 2.8m bedroom", () => {
    render(<CADRCalculator />);

    // 4 * 3.5 * 2.8 = 39.2 m3
    // At default 5 ACH: 39.2 * 5 = 196 m3/h
    expect(screen.getByText("39.2 m³")).toBeInTheDocument();
    expect(screen.getByText("196 m³/h")).toBeInTheDocument();
  });

  it("updates adequacy badge when purifier CADR is entered", () => {
    render(<CADRCalculator />);

    const input = screen.getByLabelText("Purifier CADR");
    fireEvent.change(input, { target: { value: "250" } });

    // 250 / 39.2 = 6.38 ACH -> Adequate
    expect(screen.getByText(/Adequate Coverage/i)).toBeInTheDocument();
  });
});

describe("SourceControlList", () => {
  const mockGuidance: SourceControlGuidance[] = [
    {
      id: "GUIDE_1",
      title: "Eliminate Mosquito Coils",
      category: "combustion",
      budget_tier: "no_cost",
      impact_summary: "Smoke equals 75-137 cigarettes.",
      action_steps: ["Use plug-in vaporizers or bed nets."],
      scientific_evidence: "Liu et al. (2003)",
      applicable_rooms: ["bedroom"],
    },
    {
      id: "GUIDE_2",
      title: "Install Weatherstripping",
      category: "filtration",
      budget_tier: "affordable",
      impact_summary: "Stops infiltration.",
      action_steps: ["Apply foam around window edges."],
      scientific_evidence: "LBNL study",
      applicable_rooms: ["living_room"],
    },
  ];

  it("renders guidance items and filters by budget tier", () => {
    render(<SourceControlList guidanceList={mockGuidance} />);

    expect(screen.getByText("Eliminate Mosquito Coils")).toBeInTheDocument();
    expect(screen.getByText("Install Weatherstripping")).toBeInTheDocument();

    const select = screen.getByLabelText("Filter by budget tier");
    fireEvent.change(select, { target: { value: "no_cost" } });

    expect(screen.getByText("Eliminate Mosquito Coils")).toBeInTheDocument();
    expect(screen.queryByText("Install Weatherstripping")).not.toBeInTheDocument();
  });
});
