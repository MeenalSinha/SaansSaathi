import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiurnalCurve } from "./diurnal-curve";
import { PlanTimeline } from "./plan-timeline";
import type { DailyPlanDomain } from "@/lib/api/types";

const mockPlan: DailyPlanDomain = {
  id: "plan-1",
  household_id: "hh-1",
  plan_date: "2026-11-28",
  status: "active",
  summary: "Tailored daily routine to minimize exposure during morning and evening inversions.",
  input_context_hash: "abcdef1234567890",
  forecast_snapshot: {
    hourly_pm25: {
      "6": 240,
      "7": 260,
      "8": 230,
      "12": 85,
      "13": 80,
      "14": 90,
      "19": 220,
    },
  },
  activities: [
    {
      id: "act-1",
      daily_plan_id: "plan-1",
      activity_type: "morning_exercise",
      title: "Morning Workout / Walk (Shifted)",
      description: "Rescheduled workout to avoid peak winter inversion smog.",
      original_time: "2026-11-28T07:00:00+05:30",
      suggested_start: "2026-11-28T11:00:00+05:30",
      suggested_end: "2026-11-28T11:45:00+05:30",
      forecast_pm25: 110,
      forecast_aqi_category: "Poor",
      reason: "Morning inversion traps ground-level particles.",
      action_status: "recommended",
      rule_id: "RULE_OA_001_v1",
      created_at: "2026-11-28T05:00:00+05:30",
      updated_at: "2026-11-28T05:00:00+05:30",
    },
    {
      id: "act-2",
      daily_plan_id: "plan-1",
      activity_type: "ventilation",
      title: "Midday Window Flush & Fresh Air Pulse",
      description: "Brief cross-ventilation during peak solar boundary-layer mixing.",
      original_time: null,
      suggested_start: "2026-11-28T13:00:00+05:30",
      suggested_end: "2026-11-28T13:20:00+05:30",
      forecast_pm25: 80,
      forecast_aqi_category: "Moderate",
      reason: "Midday solar mixing breaks the ground inversion.",
      action_status: "recommended",
      rule_id: "RULE_VT_001_v1",
      created_at: "2026-11-28T05:00:00+05:30",
      updated_at: "2026-11-28T05:00:00+05:30",
    },
  ],
  created_at: "2026-11-28T05:00:00+05:30",
  updated_at: "2026-11-28T05:00:00+05:30",
};

describe("DiurnalCurve", () => {
  it("renders 24-hour visual bar chart with title and legend", () => {
    render(<DiurnalCurve hourlyPm25={{ "7": 260, "13": 80 }} />);
    expect(screen.getByText("Diurnal PM2.5 Inversion Dynamics")).toBeInTheDocument();
    expect(screen.getByText("Recommended window: 12:00 – 15:00")).toBeInTheDocument();
  });
});

describe("PlanTimeline", () => {
  it("renders plan summary, household name, and activity timeline items", () => {
    render(<PlanTimeline initialPlan={mockPlan} householdName="Sinha Residence" />);
    expect(screen.getByText("Sinha Residence")).toBeInTheDocument();
    expect(screen.getByText("Morning Workout / Walk (Shifted)")).toBeInTheDocument();
    expect(screen.getByText("Midday Window Flush & Fresh Air Pulse")).toBeInTheDocument();
    expect(screen.getByText("RULE_OA_001_v1")).toBeInTheDocument();
    expect(screen.getByText("RULE_VT_001_v1")).toBeInTheDocument();
  });

  it("opens reschedule modal when clicking reschedule button", () => {
    render(<PlanTimeline initialPlan={mockPlan} householdName="Sinha Residence" />);
    const rescheduleBtns = screen.getAllByRole("button", { name: /reschedule/i });
    fireEvent.click(rescheduleBtns[0]!);
    expect(screen.getByText(/Reschedule: Morning Workout/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Start Time")).toBeInTheDocument();
    expect(screen.getByLabelText("End Time")).toBeInTheDocument();
  });
});
