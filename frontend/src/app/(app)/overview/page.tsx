import {
  Bell,
  CloudSun,
  ListChecks,
  MapPin,
  Pencil,
  Settings as SettingsIcon,
  Wind,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Metric } from "@/components/ui/metric";
import { SectionHeading } from "@/components/ui/section-heading";
import { NAV_GROUPS } from "@/config/navigation";
import { AirQualityBadge } from "@/features/air-intelligence/air-quality-badge";
import { CompletionCard } from "@/features/household/completion-card";
import { ACTIVITY_KEYS } from "@/features/household/form-model";
import { RecommendationsList } from "@/features/recommendations/recommendations-list";
import { api } from "@/lib/api/endpoints";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { describeApiError } from "@/lib/api/messages";
import { getServerApi } from "@/lib/api/server";
import type {
  EnvironmentalSummaryResponse,
  RecommendationEvaluationResponse,
} from "@/lib/api/types";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("overview.title") };
export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const serverApi = await getServerApi();
  let result;
  try {
    result = await loadPrimaryHousehold(serverApi);
  } catch (error) {
    return <ErrorState title={t("errors.unavailable")} message={describeApiError(error)} />;
  }
  const { household, count } = result;
  if (!household) redirect("/onboarding");

  // Fetch Environmental Summary and Recommendations if location is present
  let envSummary: EnvironmentalSummaryResponse | null = null;
  let recsResponse: RecommendationEvaluationResponse | null = null;

  const loc = household.location;
  if (loc && loc.latitude_rounded !== null && loc.longitude_rounded !== null) {
    try {
      envSummary = await api.getEnvironmentalSummary(serverApi, {
        latitude: loc.latitude_rounded,
        longitude: loc.longitude_rounded,
        locality: loc.locality ?? undefined,
        city: loc.city,
      });

      if (envSummary && envSummary.aqi.aqi !== null && envSummary.aqi.aqi !== undefined) {
        try {
          recsResponse = await api.evaluateRecommendations(serverApi, {
            household_id: household.id,
            aqi: envSummary.aqi.aqi,
          });
        } catch {
          // Graceful degradation for recommendation evaluation
        }
      }
    } catch {
      // Graceful degradation: show empty or offline state
    }
  }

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
          {/* Air Quality Intelligence Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle as="h2">{t("overview.environment.title")}</CardTitle>
              {envSummary ? (
                <Button asChild size="sm" variant="secondary">
                  <Link href="/air-intelligence">
                    <Wind className="size-4 mr-1.5" />
                    Full Air Intelligence
                  </Link>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="py-5">
              {envSummary ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-card border border-border">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {envSummary.locality || envSummary.city} · Indian National AQI
                      </div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-4xl font-extrabold tracking-tight text-foreground">
                          {envSummary.aqi.aqi ?? "—"}
                        </span>
                        <AirQualityBadge
                          aqi={envSummary.aqi.aqi}
                          category={envSummary.aqi.category}
                          size="md"
                        />
                      </div>
                      {envSummary.aqi.dominant_pollutant_display ? (
                        <p className="text-xs text-muted-foreground">
                          Dominant Pollutant:{" "}
                          <strong className="text-foreground">
                            {envSummary.aqi.dominant_pollutant_display}
                          </strong>
                        </p>
                      ) : null}
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1 sm:text-right border-t sm:border-t-0 sm:border-l border-border pt-3 sm:pt-0 sm:pl-4">
                      {envSummary.weather ? (
                        <div>
                          Weather:{" "}
                          <strong className="text-foreground">
                            {envSummary.weather.temperature_c}°C ·{" "}
                            {envSummary.weather.relative_humidity_pct}% RH
                          </strong>
                        </div>
                      ) : null}
                      {envSummary.station ? (
                        <div className="flex items-center sm:justify-end gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>
                            {envSummary.station.station_name}
                            {envSummary.station.approximate_distance_km !== null &&
                            envSummary.station.approximate_distance_km !== undefined
                              ? ` (~${envSummary.station.approximate_distance_km.toFixed(1)} km)`
                              : ""}
                          </span>
                        </div>
                      ) : null}
                      {envSummary.freshness ? (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {envSummary.freshness.status_label}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {envSummary.pollutants && envSummary.pollutants.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {envSummary.pollutants.slice(0, 4).map((p) => (
                        <div key={p.key} className="p-2.5 rounded border border-border bg-muted/20">
                          <div className="font-semibold text-foreground">
                            {p.display_name.split(" ")[0]}
                          </div>
                          <div className="text-base font-bold mt-0.5">
                            {p.value !== null ? p.value : "—"}{" "}
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {p.unit}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <EmptyState icon={CloudSun} title={t("common.notYetAvailable")}>
                  {t("overview.environment.body")}
                </EmptyState>
              )}
            </CardContent>
          </Card>

          {/* Household Summary Card */}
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

          {/* Today's Recommendations Card */}
          <Card>
            <CardHeader>
              <CardTitle as="h2">{t("overview.recommendations.title")}</CardTitle>
            </CardHeader>
            <CardContent className="py-5">
              {recsResponse && recsResponse.recommendations ? (
                <RecommendationsList
                  recommendations={recsResponse.recommendations}
                  rulesEvaluatedCount={recsResponse.rules_evaluated_count}
                  disclaimer={recsResponse.disclaimer}
                />
              ) : (
                <EmptyState icon={ListChecks} title={t("common.notYetAvailable")}>
                  {t("overview.recommendations.body")}
                </EmptyState>
              )}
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
              <Button asChild variant="secondary">
                <Link href="/air-intelligence">
                  <Wind className="size-4" aria-hidden="true" />
                  Air Intelligence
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
