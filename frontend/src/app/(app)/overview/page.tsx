import { CloudSun, Bell, ListChecks, Pencil, Settings as SettingsIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Metric } from "@/components/ui/metric";
import { SectionHeading } from "@/components/ui/section-heading";
import { Badge } from "@/components/ui/badge";
import { NAV_GROUPS } from "@/config/navigation";
import { CompletionCard } from "@/features/household/completion-card";
import { ACTIVITY_KEYS } from "@/features/household/form-model";
import { describeApiError } from "@/lib/api/messages";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { getServerApi } from "@/lib/api/server";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("overview.title") };
export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  let result;
  try {
    result = await loadPrimaryHousehold(await getServerApi());
  } catch (error) {
    return <ErrorState title={t("errors.unavailable")} message={describeApiError(error)} />;
  }
  const { household, count } = result;
  if (!household) redirect("/onboarding");

  const g = household.member_groups;
  const a = household.activity_preferences;
  const activities = [
    ...ACTIVITY_KEYS.filter((k) => a[k]).map((k) => t(`onboarding.activities.${k}`)),
    ...(a.other ?? []).map((k) => t(`onboarding.activities.other.${k}`)),
  ];
  const planned = NAV_GROUPS.flatMap((x) => x.items).filter((i) => i.status === "planned");
  const name = household.display_name ?? t("nav.household");

  return (
    <div className="space-y-6">
      <SectionHeading
        title={`${t("overview.title")}: ${name}`}
        description={t("overview.welcome")}
      />
      {count > 1 ? <Alert tone="info">{t("overview.multiple", { count, name })}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.environment.title")}</CardTitle>
            </CardHeader>
            <CardContent className="py-5">
              <EmptyState icon={CloudSun} title={t("common.notYetAvailable")}>
                {t("overview.environment.body")}
              </EmptyState>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.summaryTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 py-5">
              <dl className="grid gap-3 sm:grid-cols-3">
                <Metric
                  label={t("overview.members")}
                  value={g.adults + (g.children ?? 0) + (g.older_adults ?? 0)}
                  hint={t("overview.membersValue", {
                    adults: g.adults,
                    children: g.children ?? 0,
                    older: g.older_adults ?? 0,
                  })}
                />
                <Metric
                  label={t("overview.budget")}
                  value={
                    household.monthly_budget_inr === null
                      ? t("common.notProvided")
                      : t("overview.budgetValue", {
                          amount: household.monthly_budget_inr.toLocaleString("en-IN"),
                        })
                  }
                />
                <Metric
                  label={t("overview.locationTitle")}
                  value={household.location?.label ?? t("common.notProvided")}
                  hint={
                    household.location
                      ? [household.location.city, household.location.region]
                          .filter(Boolean)
                          .join(", ")
                      : undefined
                  }
                />
              </dl>
              <div>
                <p className="text-sm font-medium">{t("overview.activities")}</p>
                <p className="mt-1 text-sm text-muted">
                  {activities.length ? activities.join(", ") : t("overview.noActivities")}
                </p>
              </div>
              {!household.location ? (
                <Alert
                  tone="warning"
                  title={t("overview.noLocation")}
                  actions={
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/household">{t("overview.addLocation")}</Link>
                    </Button>
                  }
                />
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.recommendations.title")}</CardTitle>
            </CardHeader>
            <CardContent className="py-5">
              <EmptyState icon={ListChecks} title={t("common.notYetAvailable")}>
                {t("overview.recommendations.body")}
              </EmptyState>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.quickActions")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 py-5">
              <Button asChild variant="secondary">
                <Link href="/household">
                  <Pencil className="size-4" aria-hidden="true" />
                  {t("overview.editHousehold")}
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/settings">
                  <SettingsIcon className="size-4" aria-hidden="true" />
                  {t("overview.openSettings")}
                </Link>
              </Button>
            </CardContent>
          </Card>
          <CompletionCard completion={household.completion} />
          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.notifications.title")}</CardTitle>
            </CardHeader>
            <CardContent className="py-5">
              <EmptyState icon={Bell} title={t("common.notYetAvailable")}>
                {t("overview.notifications.body")}
              </EmptyState>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.modules.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 py-5">
              <p className="text-sm text-muted">{t("overview.modules.body")}</p>
              <ul className="flex flex-wrap gap-2">
                {planned.map((m) => (
                  <li key={m.id}>
                    <Badge>{t(m.labelKey)}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
