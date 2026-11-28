import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FamilyCard } from "./family-recommendation-card";
import { FamilySummaryCard } from "./family-summary";
import type { FamilyProtectionSummary, FamilyRecommendationCard } from "@/lib/api/types";

const mockCard: FamilyRecommendationCard = {
  id: "card-1",
  rule_id: "RULE_FAM_CHILD_PLAY",
  target_group: "children",
  priority: "urgent",
  title: "School Recess & Outdoor Play Suspension",
  action: "Advise keeping children indoors during peak morning inversion and school commute hours.",
  reason: "Higher respiratory rate per kg body mass.",
  trigger_condition: "AQI > 200 or PM2.5 > 90 µg/m³",
  limitations: "Indoor play requires baseline indoor particulate filtration.",
  source_reference: "CPCB Comprehensive Environmental Pollution Index & WHO Child Guidelines",
  validity_hours: 24,
  forecast_trend: "Elevated through 10:00 AM",
  current_metric_summary: "AQI 245 (Poor), PM2.5 115 µg/m³",
  timestamp: "2026-11-28T05:00:00+05:30",
};

const mockSummary: FamilyProtectionSummary = {
  household_id: "hh-1",
  aqi: 245,
  aqi_category: "Poor",
  pm25: 115.5,
  dominant_pollutant: "PM2.5",
  conservative_guidance_active: true,
  disclaimer:
    "SaansSaathi provides precautionary public health information and environmental exposure reduction guidance. It is not a clinical medical diagnostic service.",
  generated_at: "2026-11-28T05:00:00+05:30",
  source_refs: ["CPCB", "WHO"],
  active_member_groups: {
    adults: 2,
    children: 2,
    older_adults: 1,
  },
  group_recommendations: {
    children: [mockCard],
    general_household: [],
  },
  today_priorities: [
    "Prioritize continuous filtration in bedrooms occupied by infants, children, or elderly.",
  ],
};

describe("Family Protection Components", () => {
  it("renders recommendation card with target group and priority", () => {
    render(<FamilyCard card={mockCard} />);

    expect(screen.getByText("School Recess & Outdoor Play Suspension")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Advise keeping children indoors during peak morning inversion and school commute hours.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("urgent")).toBeInTheDocument();
    expect(screen.getByText("Children & Infants")).toBeInTheDocument();
    expect(screen.getByText(/Higher respiratory rate per kg body mass/)).toBeInTheDocument();
  });

  it("renders summary card and triggers preferences modal callback", () => {
    const onOpen = vi.fn();
    render(<FamilySummaryCard summary={mockSummary} onOpenPreferences={onOpen} />);

    expect(screen.getByText("Family Protection Intelligence")).toBeInTheDocument();
    expect(screen.getByText("Children: 2")).toBeInTheDocument();
    expect(screen.getByText("Older Adults: 1")).toBeInTheDocument();
    expect(screen.getByText("Cautious Mode Active")).toBeInTheDocument();

    const editBtn = screen.getByRole("button", {
      name: /Edit household member group preferences/i,
    });
    fireEvent.click(editBtn);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
