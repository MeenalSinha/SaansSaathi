import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { AirQualityBadge } from "@/features/air-intelligence/air-quality-badge";
import { DataProvenanceCard } from "@/features/air-intelligence/data-provenance-card";
import { HourlyForecastChart } from "@/features/air-intelligence/hourly-forecast-chart";
import { PollutantCard } from "@/features/air-intelligence/pollutant-card";
import { StationInformationCard } from "@/features/air-intelligence/station-information-card";
import { WeatherSummaryCard } from "@/features/air-intelligence/weather-summary-card";
import { api } from "@/lib/api/endpoints";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { describeApiError } from "@/lib/api/messages";
import { getServerApi } from "@/lib/api/server";
import type { EnvironmentalSummaryResponse } from "@/lib/api/types";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Air Intelligence — Real-Time AQI & Forecast",
};

export const dynamic = "force-dynamic";

export default async function AirIntelligencePage() {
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
          title="Air Intelligence"
          description="Real-time air-quality observations, forecasts, and environmental metrics."
        />
        <Alert tone="warning">
          Your household does not have a confirmed location yet. Please configure your neighbourhood
          location to view local air quality intelligence.
        </Alert>
        <Link href="/household">
          <Button>Update Household Location</Button>
        </Link>
      </div>
    );
  }

  let summary: EnvironmentalSummaryResponse;
  try {
    summary = await api.getEnvironmentalSummary(client, {
      latitude: loc.latitude_rounded,
      longitude: loc.longitude_rounded,
      locality: loc.locality ?? undefined,
      city: loc.city,
    });
  } catch (error) {
    return (
      <div className="space-y-6">
        <SectionHeading
          title="Air Intelligence"
          description="Real-time air-quality observations, forecasts, and environmental metrics."
        />
        <ErrorState
          title="Environmental Service Offline"
          message={`Unable to load environmental data: ${describeApiError(error)}`}
        />
      </div>
    );
  }

  const locationLabel = [summary.locality, summary.city, summary.region].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/overview"
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground transition"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Back to Overview
            </Link>
          </div>
          <SectionHeading
            title={`Air Intelligence: ${locationLabel}`}
            description={`Ambient environmental intelligence near ${summary.latitude_rounded}°N, ${summary.longitude_rounded}°E`}
          />
        </div>
      </div>

      {/* Hero AQI Status Card */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Indian National AQI (CPCB Standard)
                </span>
                <span className="text-xs text-muted-foreground">· {summary.aqi.source_type}</span>
              </div>

              <div className="flex items-baseline gap-4">
                <span className="text-5xl font-extrabold tracking-tight text-foreground">
                  {summary.aqi.aqi !== null && summary.aqi.aqi !== undefined
                    ? summary.aqi.aqi
                    : "—"}
                </span>
                <AirQualityBadge aqi={summary.aqi.aqi} category={summary.aqi.category} size="lg" />
              </div>

              {summary.aqi.dominant_pollutant_display ? (
                <p className="text-sm text-muted-foreground">
                  Dominant Pollutant:{" "}
                  <strong className="text-foreground">
                    {summary.aqi.dominant_pollutant_display}
                  </strong>
                </p>
              ) : null}

              {summary.aqi.is_insufficient_data ? (
                <div className="flex items-start gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{summary.aqi.insufficient_reason}</span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 md:text-right border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 text-xs text-muted-foreground">
              <div>
                Methodology:{" "}
                <span className="font-medium text-foreground">
                  {summary.aqi.methodology_version}
                </span>
              </div>
              <div>
                Location: <span className="font-medium text-foreground">{locationLabel}</span>
              </div>
              {summary.station ? (
                <div>
                  Monitoring Station:{" "}
                  <span className="font-medium text-foreground">
                    {summary.station.station_name}
                    {summary.station.approximate_distance_km !== null &&
                    summary.station.approximate_distance_km !== undefined
                      ? ` (~${summary.station.approximate_distance_km.toFixed(1)} km)`
                      : ""}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hourly Forecast Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle as="h2">24-Hour Forecast & Inversion Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <HourlyForecastChart points={summary.hourly_forecast ?? []} />
        </CardContent>
      </Card>

      {/* Detailed Pollutants Breakdown */}
      {summary.pollutants && summary.pollutants.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Individual Pollutant Measurements ({summary.pollutants.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {summary.pollutants.map((p) => (
              <PollutantCard key={p.key} pollutant={p} />
            ))}
          </div>
        </div>
      ) : null}

      {/* Meteorology & Station Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <WeatherSummaryCard weather={summary.weather} />
        {summary.station ? <StationInformationCard station={summary.station} /> : null}
      </div>

      {/* Data Provenance & Freshness */}
      {summary.freshness ? (
        <DataProvenanceCard
          freshness={summary.freshness}
          attributions={summary.attributions ?? []}
        />
      ) : null}
    </div>
  );
}
