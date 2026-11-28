import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { PlanTimeline } from "@/features/daily-plan/plan-timeline";
import { api } from "@/lib/api/endpoints";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { describeApiError } from "@/lib/api/messages";
import { getServerApi } from "@/lib/api/server";
import type { DailyPlanDomain } from "@/lib/api/types";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "AI-Powered Daily Routine Planner — SaansSaathi",
  description:
    "Proactive, hour-by-hour household routine scheduling tailored to diurnal Delhi NCR winter smog and inversion forecasts.",
};

export const dynamic = "force-dynamic";

export default async function DailyPlanPage() {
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

  const loc = household.location;
  if (!loc || loc.latitude_rounded === null || loc.longitude_rounded === null) {
    return (
      <div className="space-y-6">
        <SectionHeading
          title="Daily Routine Planner"
          description="Hour-by-hour activity optimization for exposure reduction."
        />
        <Alert tone="warning">
          Your household does not have a confirmed location yet. Please configure your neighbourhood
          location to generate a tailored daily routine plan.
        </Alert>
        <Link href="/household">
          <Button>Update Household Location</Button>
        </Link>
      </div>
    );
  }

  let plan: DailyPlanDomain;
  try {
    plan = await api.getDailyPlan(client);
  } catch {
    // If not found yet, generate today's plan
    try {
      plan = await api.generateDailyPlan(client);
    } catch (err: unknown) {
      return <ErrorState title="Daily Planner Unavailable" message={describeApiError(err)} />;
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="AI-Powered Daily Routine Planner"
        description="Diurnal smog intelligence matching exercise, commute, and ventilation windows to the cleanest hours of the day."
      />
      <PlanTimeline initialPlan={plan} householdName={household.display_name ?? "My Household"} />
    </div>
  );
}
