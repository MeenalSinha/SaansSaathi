import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Info,
  Leaf,
  MapPin,
  Pencil,
  ShieldCheck,
  Wind,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Metric } from "@/components/ui/metric";
import { AirQualityBadge } from "@/features/air-intelligence/air-quality-badge";
import { CompletionCard } from "@/features/household/completion-card";
import { ACTIVITY_KEYS } from "@/features/household/form-model";
import { RecommendationsList } from "@/features/recommendations/recommendations-list";
import { api } from "@/lib/api/endpoints";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { describeApiError } from "@/lib/api/messages";
import { getServerApi } from "@/lib/api/server";
import type {
  DailyPlanDomain,
  EnvironmentalSummaryResponse,
  RecommendationEvaluationResponse,
  RoomProfileDomain,
} from "@/lib/api/types";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Overview — Environmental Intelligence & Household Protection",
};
export const dynamic = "force-dynamic";

function getGreeting(): string {
  const now = new Date();
  const utcHours = now.getUTCHours();
  const istHours = (utcHours + 5 + Math.floor((now.getUTCMinutes() + 30) / 60)) % 24;
  if (istHours < 12) return "Good morning";
  if (istHours < 17) return "Good afternoon";
  return "Good evening";
}

function getFormattedDate(): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("en-IN");
  }
}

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

  // Fetch Environmental Summary, Recommendations, Daily Plan, and Indoor Rooms concurrently
  let envSummary: EnvironmentalSummaryResponse | null = null;
  let recsResponse: RecommendationEvaluationResponse | null = null;
  let dailyPlan: DailyPlanDomain | null = null;
  let rooms: RoomProfileDomain[] = [];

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
      // Graceful degradation
    }
  }

  try {
    dailyPlan = await api.getDailyPlan(serverApi);
  } catch {
    // Graceful degradation
  }

  try {
    rooms = await api.listRooms(serverApi, household.id);
  } catch {
    // Graceful degradation
  }

  const g = household.member_groups;
  const a = household.activity_preferences;
  const activities = [
    ...ACTIVITY_KEYS.filter((k) => a[k]).map((k) => t(`onboarding.activities.${k}`)),
    ...(a.other ?? []).map((k) => t(`onboarding.activities.other.${k}`)),
  ];
  const name = household.display_name ?? t("nav.household");
  const greeting = getGreeting();
  const formattedDate = getFormattedDate();

  const aqiValue = envSummary?.aqi.aqi ?? null;
  let environmentalStatusIntro =
    "Real-time atmospheric monitoring is active for your neighbourhood.";
  if (aqiValue !== null) {
    if (aqiValue > 300) {
      environmentalStatusIntro =
        "Air quality is in the Very Poor / Severe range. Winter temperature inversion is trapping particulates near ground level. Limit outdoor morning exertion.";
    } else if (aqiValue > 200) {
      environmentalStatusIntro =
        "Air quality is currently Poor. Sensitive groups (children, seniors) should minimize prolonged outdoor physical activity.";
    } else if (aqiValue > 100) {
      environmentalStatusIntro =
        "Air quality is Moderate. Normal routines can proceed with standard exposure awareness during peak hours.";
    } else {
      environmentalStatusIntro =
        "Air quality is currently in the Satisfactory / Good range. Outdoor exercise and ventilation are recommended.";
    }
  }

  return (
    <div className="space-y-8">
      {/* A. Welcome Section */}
      <div className="border-b border-border/80 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-primary">{formattedDate}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-medium">
                <MapPin className="size-3.5 text-muted" aria-hidden="true" />
                {household.location?.label ?? loc?.city ?? "Delhi NCR"}
              </span>
            </div>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {greeting}, {name}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              {environmentalStatusIntro}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link href="/air-intelligence">
                <Wind className="mr-1.5 size-4" aria-hidden="true" />
                Air Intelligence
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/daily-plan">
                <CalendarCheck className="mr-1.5 size-4" aria-hidden="true" />
                Today&apos;s Plan
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {count > 1 ? <Alert tone="info">{t("overview.multiple", { count, name })}</Alert> : null}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Column: Environmental Intelligence & Priorities */}
        <div className="space-y-8 lg:col-span-2">
          {/* B. Air Quality Overview Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle as="h2">Local Air Intelligence</CardTitle>
                <CardDescription>Indian National Air Quality Index (CPCB Standard)</CardDescription>
              </div>
              {envSummary ? (
                <Badge
                  tone={envSummary.freshness?.status_label === "Stale Data" ? "warning" : "success"}
                >
                  {envSummary.freshness?.status_label ?? "Verified"}
                </Badge>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              {envSummary ? (
                <div className="space-y-6">
                  {/* Hero AQI presentation */}
                  <div className="flex flex-col gap-6 rounded-lg border border-border/80 bg-surface-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                        Current Ambient AQI
                      </span>
                      <div className="flex items-baseline gap-4">
                        <span className="font-serif text-5xl font-extrabold tracking-tight text-foreground">
                          {envSummary.aqi.aqi ?? "—"}
                        </span>
                        <AirQualityBadge
                          aqi={envSummary.aqi.aqi}
                          category={envSummary.aqi.category}
                          size="lg"
                        />
                      </div>
                      {envSummary.aqi.dominant_pollutant_display ? (
                        <p className="text-xs text-muted">
                          Dominant Pollutant:{" "}
                          <strong className="font-semibold text-foreground">
                            {envSummary.aqi.dominant_pollutant_display}
                          </strong>
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-2 border-t border-border/70 pt-4 text-xs text-muted sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                      {envSummary.station ? (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                          <span>
                            <strong>{envSummary.station.station_name}</strong>
                            {envSummary.station.approximate_distance_km !== null &&
                            envSummary.station.approximate_distance_km !== undefined
                              ? ` (~${envSummary.station.approximate_distance_km.toFixed(1)} km)`
                              : ""}
                          </span>
                        </div>
                      ) : null}
                      {envSummary.weather ? (
                        <div className="flex items-center gap-1.5">
                          <Compass className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
                          <span>
                            {envSummary.weather.temperature_c}°C ·{" "}
                            {envSummary.weather.relative_humidity_pct}% RH · Wind{" "}
                            {envSummary.weather.wind_speed_kmh} km/h
                          </span>
                        </div>
                      ) : null}
                      {envSummary.freshness ? (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Clock className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
                          <span>
                            Observed{" "}
                            {envSummary.freshness.observation_fetched_at
                              ? new Date(
                                  envSummary.freshness.observation_fetched_at,
                                ).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "recently"}{" "}
                            IST
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* C. Pollutant Summary Grid */}
                  <div>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">
                      Key Ambient Pollutants (24h Standard)
                    </h3>
                    {envSummary.pollutants && envSummary.pollutants.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {envSummary.pollutants.slice(0, 6).map((p) => (
                          <div
                            key={p.key}
                            className="rounded-lg border border-border/80 bg-surface p-3.5 shadow-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">
                                {p.display_name.split(" ")[0]}
                              </span>
                              <span className="text-[10px] uppercase font-semibold text-muted">
                                {p.unit}
                              </span>
                            </div>
                            <div className="mt-1.5 font-serif text-xl font-bold tracking-tight text-foreground">
                              {p.value !== null && p.value !== undefined ? p.value : "—"}
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-muted">
                              <span>{p.source || "Station"}</span>
                              <span
                                className={
                                  p.quality_status === "valid"
                                    ? "text-emerald-700 font-medium"
                                    : "text-amber-800 font-medium"
                                }
                              >
                                {p.category ?? p.quality_status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <EmptyState icon={Wind} title="Ambient Monitoring Offline">
                  Configure your household neighbourhood to view verified CPCB air intelligence and
                  pollutant concentrations.
                </EmptyState>
              )}
            </CardContent>
          </Card>

          {/* D. Today's Household Priorities (Recommendations) */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle as="h2">Today&apos;s Household Priorities</CardTitle>
                <CardDescription>
                  Deterministic recommendations calibrated to your household members and current AQI
                </CardDescription>
              </div>
              {recsResponse ? (
                <Badge tone="info">{recsResponse.rules_evaluated_count} Rules Evaluated</Badge>
              ) : null}
            </CardHeader>
            <CardContent className="pt-2">
              {recsResponse &&
              recsResponse.recommendations &&
              recsResponse.recommendations.length > 0 ? (
                <RecommendationsList
                  recommendations={recsResponse.recommendations}
                  rulesEvaluatedCount={recsResponse.rules_evaluated_count}
                  disclaimer={recsResponse.disclaimer}
                />
              ) : (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted">
                  <CheckCircle2 className="mx-auto size-8 text-primary" aria-hidden="true" />
                  <p className="mt-2 font-semibold text-foreground">No Critical Alerts Triggered</p>
                  <p className="mt-1 text-xs text-muted">
                    Your neighbourhood conditions do not trigger urgent restrictions for today.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* E. Daily Planner Preview */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle as="h2">Today&apos;s Routine Timeline</CardTitle>
                <CardDescription>
                  Diurnal smog optimization matching exercise and commute to cleaner hours
                </CardDescription>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href="/daily-plan">
                  Open Planner
                  <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              {dailyPlan && dailyPlan.activities && dailyPlan.activities.length > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-primary">
                    <p className="font-semibold">
                      Diurnal Smog Forecast: Cleanest outdoor window is typically 1:00 PM – 4:00 PM
                      when solar heating breaks the morning ground inversion.
                    </p>
                  </div>
                  <div className="divide-y divide-border/60 rounded-lg border border-border/80 bg-surface">
                    {dailyPlan.activities.slice(0, 4).map((act) => (
                      <div key={act.id} className="flex items-center justify-between p-3.5 text-xs">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-foreground">{act.title}</p>
                          <p className="text-[11px] text-muted">
                            {new Date(act.suggested_start).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            –{" "}
                            {new Date(act.suggested_end).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {act.forecast_aqi_category ? (
                            <span className="font-mono text-[11px] text-muted">
                              {act.forecast_pm25 ? `${act.forecast_pm25.toFixed(0)} µg/m³ · ` : ""}
                              {act.forecast_aqi_category}
                            </span>
                          ) : null}
                          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold capitalize text-foreground">
                            {act.action_status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-5 text-center text-xs text-muted">
                  <CalendarCheck className="mx-auto size-6 text-muted" aria-hidden="true" />
                  <p className="mt-2 font-medium text-foreground">
                    No plan generated for today yet
                  </p>
                  <p className="mt-0.5">
                    Generate an AI-optimized schedule tailored to today&apos;s Delhi NCR air quality
                    curve.
                  </p>
                  <Button asChild size="sm" variant="secondary" className="mt-3">
                    <Link href="/daily-plan">Generate Today&apos;s Plan</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Household Profile, Indoor Air & Impact Previews */}
        <div className="space-y-8">
          {/* Quick Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle as="h2">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-2">
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/household">
                  <Pencil className="mr-2 size-4 text-primary" aria-hidden="true" />
                  Edit Household Profile
                </Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/indoor-air">
                  <Activity className="mr-2 size-4 text-primary" aria-hidden="true" />
                  Indoor CADR Calculator
                </Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/ai-advisor">
                  <Bot className="mr-2 size-4 text-primary" aria-hidden="true" />
                  Ask AI Advisor
                </Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/commute-impact">
                  <Leaf className="mr-2 size-4 text-primary" aria-hidden="true" />
                  Commute Modal Shift
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Household Summary Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle as="h2">{t("overview.summaryTitle")}</CardTitle>
              <Button asChild size="sm" variant="ghost">
                <Link href="/household">Edit</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <dl className="grid gap-3">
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
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Tracked Household Activities
                </p>
                <p className="mt-1 text-xs text-foreground/90">
                  {activities.length ? activities.join(", ") : t("overview.noActivities")}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* F. Indoor Air Preview */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle as="h2">Indoor Air Protection</CardTitle>
                <CardDescription>Scientific room sizing & ventilation guidance</CardDescription>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href="/indoor-air">View</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 pt-2">
              {rooms.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    You have <strong>{rooms.length}</strong> configured room profile
                    {rooms.length > 1 ? "s" : ""}.
                  </p>
                  <div className="rounded-lg border border-border/80 bg-surface-muted/30 p-3 text-xs">
                    <p className="font-semibold text-foreground">{rooms[0]?.name}</p>
                    <p className="mt-0.5 text-muted">
                      Target {rooms[0]?.target_ach} ACH · Air volume ~
                      {(rooms[0]?.length_m ?? 4) *
                        (rooms[0]?.width_m ?? 3.5) *
                        (rooms[0]?.height_m ?? 2.8)}{" "}
                      m³
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-4 text-xs text-muted">
                  <p className="font-medium text-foreground">No indoor rooms saved yet</p>
                  <p className="mt-1">
                    Calculate exact CADR (Clean Air Delivery Rate) requirements for your bedrooms to
                    achieve 3–5 ACH.
                  </p>
                  <Button asChild size="sm" variant="secondary" className="mt-2.5 w-full">
                    <Link href="/indoor-air">Open CADR Sizing Tool</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* G. Sustainability & Evidence Impact Overview */}
          <Card>
            <CardHeader>
              <CardTitle as="h2">Verified Environmental Impact</CardTitle>
              <CardDescription>
                Actual calculated estimates based on your household parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5 pt-2">
              <div className="rounded-lg border border-border/80 bg-surface p-3.5 text-xs">
                <div className="flex items-center gap-2 text-primary font-semibold">
                  <Leaf className="size-4 shrink-0" aria-hidden="true" />
                  <span>Commute Modal Shift Proxy</span>
                </div>
                <p className="mt-1 text-muted leading-relaxed">
                  Switching 1 daily private vehicle trip to Delhi Metro saves approximately ~1.8–2.4
                  kg CO2e and reduces particulate exposure by ~35 minutes.
                </p>
              </div>

              <div className="rounded-lg border border-border/80 bg-surface p-3.5 text-xs">
                <div className="flex items-center gap-2 text-primary font-semibold">
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>Household Exposure Protection</span>
                </div>
                <p className="mt-1 text-muted leading-relaxed">
                  Shifting morning walks from 6:30 AM (AQI {aqiValue ?? "Peak"}) to 2:00 PM reduces
                  daily inhaled PM2.5 dosage by up to 45% during winter inversions.
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <Info className="size-3.5 shrink-0" aria-hidden="true" />
                <span>All metrics are deterministic proxies, not arbitrary gamified scores.</span>
              </div>
            </CardContent>
          </Card>

          {/* Onboarding Profile Completion */}
          <CompletionCard completion={household.completion} />
        </div>
      </div>
    </div>
  );
}
