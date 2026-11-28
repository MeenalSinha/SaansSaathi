import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type {
  NotificationEventDomain,
  NotificationPreferencesDomain,
  WeeklyReportDomain,
} from "@/lib/api/types";
import { NotificationInbox } from "./notification-inbox";
import { NotificationPreferences } from "./notification-preferences";
import { NotificationsView } from "./notifications-view";
import { WeeklyReportView } from "./weekly-report-view";

const mockPreferences: NotificationPreferencesDomain = {
  household_id: "hh-100",
  allow_severe_overrides: true,
  email_enabled: true,
  in_app_enabled: true,
  morning_briefing_time: "07:30:00",
  evening_briefing_time: "19:30:00",
  quiet_hours_start: "22:00:00",
  quiet_hours_end: "07:00:00",
  min_severity_level: "poor",
  updated_at: "2026-11-28T00:00:00Z",
};

const mockEvents: NotificationEventDomain[] = [
  {
    id: "evt-1",
    household_id: "hh-100",
    channel: "in_app",
    event_type: "severe_spike",
    title: "Severe Winter Inversion Alert",
    body: "NAQI exceeds 420 in Anand Vihar. Reschedule morning outdoor activity.",
    severity: "critical",
    read: false,
    created_at: "2026-11-28T06:00:00Z",
  },
  {
    id: "evt-2",
    household_id: "hh-100",
    channel: "in_app",
    event_type: "morning_briefing",
    title: "Morning Environmental Briefing",
    body: "Ventilation window expected between 13:00 and 15:00 today.",
    severity: "info",
    read: true,
    created_at: "2026-11-28T07:30:00Z",
  },
];

const mockReport: WeeklyReportDomain = {
  id: "rep-1",
  household_id: "hh-100",
  week_start_date: "2026-11-23",
  week_end_date: "2026-11-29",
  summary_metrics: {
    reported_inversion_avoidance_hours: 14.5,
    estimated_co2_kg_avoided: 8.2,
    daily_plans_optimized: 5,
    community_initiatives_supported: 2,
    monitored_days: 7,
  },
  highlights: [
    "Avoided 14.5 hours of peak inversion by shifting walks to afternoon.",
    "Prevented 8.2 kg of CO2e via metro commute shifts.",
  ],
  created_at: "2026-11-28T10:00:00Z",
};

describe("Phase 13: Notifications and Weekly Reports", () => {
  it("renders NotificationInbox with alert items and severity badges", () => {
    render(<NotificationInbox householdId="hh-100" initialEvents={mockEvents} />);

    expect(screen.getByText("Severe Winter Inversion Alert")).toBeInTheDocument();
    expect(screen.getByText("Morning Environmental Briefing")).toBeInTheDocument();
    expect(screen.getByText("CRITICAL")).toBeInTheDocument();
    expect(screen.getByText("INFO")).toBeInTheDocument();
    expect(screen.getByText("1 unread alert")).toBeInTheDocument();
  });

  it("filters notifications by severity in NotificationInbox", () => {
    render(<NotificationInbox householdId="hh-100" initialEvents={mockEvents} />);

    // Click 'Critical' filter tab
    const criticalTab = screen.getByRole("button", { name: "Critical" });
    fireEvent.click(criticalTab);

    expect(screen.getByText("Severe Winter Inversion Alert")).toBeInTheDocument();
    expect(screen.queryByText("Morning Environmental Briefing")).not.toBeInTheDocument();
  });

  it("renders NotificationPreferences form with quiet hours and emergency overrides", () => {
    render(<NotificationPreferences householdId="hh-100" initialPreferences={mockPreferences} />);

    expect(screen.getByText("Quiet Hours & Anti-Fatigue")).toBeInTheDocument();
    expect(screen.getByText("Quiet Hours Start")).toBeInTheDocument();
    expect(screen.getByText(/Hazardous Exposure & GRAP IV Override/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Save Notification Preferences/i }),
    ).toBeInTheDocument();
  });

  it("renders WeeklyReportView with aggregated exposure reduction metrics", () => {
    render(<WeeklyReportView householdId="hh-100" initialReport={mockReport} />);

    expect(screen.getByText("Weekly Environmental Digest")).toBeInTheDocument();
    expect(screen.getByText("14.5 hrs")).toBeInTheDocument();
    expect(screen.getByText("8.2 kg")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(
      screen.getByText(/Your household completed 5 scheduled daily routine plans/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Avoided 14.5 hours of peak inversion/i)).toBeInTheDocument();
  });

  it("renders NotificationsView with tabs allowing switching", () => {
    render(
      <NotificationsView
        householdId="hh-100"
        initialEvents={mockEvents}
        initialPreferences={mockPreferences}
        initialWeeklyReport={mockReport}
      />,
    );

    expect(screen.getByRole("button", { name: /Alert Inbox/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Alert Preferences/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Weekly Digest/i })).toBeInTheDocument();

    // Switch to Preferences tab
    fireEvent.click(screen.getByRole("button", { name: /Alert Preferences/i }));
    expect(screen.getByText("Quiet Hours & Anti-Fatigue")).toBeInTheDocument();

    // Switch to Weekly Digest tab
    fireEvent.click(screen.getByRole("button", { name: /Weekly Digest/i }));
    expect(screen.getByText("Weekly Environmental Digest")).toBeInTheDocument();
  });
});
