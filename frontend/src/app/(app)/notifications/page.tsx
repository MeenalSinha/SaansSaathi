import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { NotificationsView } from "@/features/notifications/notifications-view";
import { api } from "@/lib/api/endpoints";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { describeApiError } from "@/lib/api/messages";
import { getServerApi } from "@/lib/api/server";
import type {
  NotificationEventDomain,
  NotificationPreferencesDomain,
  WeeklyReportDomain,
} from "@/lib/api/types";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Smart Notifications & Environmental Reports — SaansSaathi",
  description:
    "Contextual, fatigue-aware notifications and weekly air intelligence reports tailored to Delhi NCR winter inversion patterns.",
};

export const dynamic = "force-dynamic";

function getDefaultWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().substring(0, 10);
}

export default async function NotificationsPage() {
  const client = await getServerApi();
  let householdResult;
  try {
    householdResult = await loadPrimaryHousehold(client);
  } catch (error) {
    return <ErrorState title={t("errors.unavailable")} message={describeApiError(error)} />;
  }

  const { household } = householdResult;
  if (!household) {
    redirect("/onboarding");
  }

  let initialEvents: NotificationEventDomain[] = [];
  let initialPrefs: NotificationPreferencesDomain = {
    household_id: household.id,
    allow_severe_overrides: true,
    email_enabled: true,
    in_app_enabled: true,
    morning_briefing_time: "07:30:00",
    evening_briefing_time: "19:30:00",
    quiet_hours_start: "22:00:00",
    quiet_hours_end: "07:00:00",
    min_severity_level: "poor",
    updated_at: new Date().toISOString(),
  };
  let initialReport: WeeklyReportDomain | null = null;

  try {
    const [eventsRes, prefsRes, reportRes] = await Promise.allSettled([
      api.listNotificationInbox(client, household.id, false, 50),
      api.getNotificationPreferences(client, household.id),
      api.getWeeklyReport(client, household.id, getDefaultWeekStart()),
    ]);

    if (eventsRes.status === "fulfilled") {
      initialEvents = eventsRes.value;
    }
    if (prefsRes.status === "fulfilled") {
      initialPrefs = prefsRes.value;
    }
    if (reportRes.status === "fulfilled") {
      initialReport = reportRes.value;
    }
  } catch {
    // Graceful fallback to defaults
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Smart Notifications & Weekly Reports"
        description="Air quality alerts, scheduled briefings, and aggregated exposure reduction reports."
      />
      <NotificationsView
        householdId={household.id}
        initialEvents={initialEvents}
        initialPreferences={initialPrefs}
        initialWeeklyReport={initialReport}
      />
    </div>
  );
}
