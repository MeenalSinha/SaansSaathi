"use client";

import { useCallback, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Metric } from "@/components/ui/metric";
import { Spinner } from "@/components/ui/spinner";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type { WeeklyReportDomain } from "@/lib/api/types";
import { Calendar, CheckCircle2, FileText, ShieldAlert } from "lucide-react";

interface WeeklyReportViewProps {
  householdId: string;
  initialReport?: WeeklyReportDomain | null;
}

function getDefaultWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().substring(0, 10);
}

export function WeeklyReportView({ householdId, initialReport }: WeeklyReportViewProps) {
  const [report, setReport] = useState<WeeklyReportDomain | null>(initialReport ?? null);
  const [weekStart, setWeekStart] = useState<string>(
    initialReport ? initialReport.week_start_date : getDefaultWeekStart(),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const client = getBrowserApi();

  const handleFetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getWeeklyReport(client, householdId, weekStart);
      setReport(res);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load weekly environmental report for the specified week.",
      );
    } finally {
      setLoading(false);
    }
  }, [client, householdId, weekStart]);

  const metrics = (report?.summary_metrics ?? {}) as {
    daily_plans_optimized?: number;
    community_initiatives_supported?: number;
    monitored_days?: number;
    reported_inversion_avoidance_hours?: number;
    estimated_co2_kg_avoided?: number;
  };

  const inversionHours = metrics.reported_inversion_avoidance_hours ?? 0;
  const co2Avoided = metrics.estimated_co2_kg_avoided ?? 0;
  const plansCount = metrics.daily_plans_optimized ?? 0;
  const initiativesCount = metrics.community_initiatives_supported ?? 0;

  return (
    <div className="space-y-6">
      {/* Date Header & Selector */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Calendar className="size-5 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-foreground">Weekly Environmental Digest</h2>
            <p className="text-xs text-muted">
              Aggregated exposure reduction, inversion windows avoided, and clean air actions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="week-start" className="text-xs font-medium text-muted">
            Week Starting:
          </label>
          <input
            id="week-start"
            type="date"
            value={weekStart}
            onChange={(e) => setWeekStart(e.target.value)}
            className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:ring-1 focus:ring-primary"
          />
          <Button size="sm" onClick={handleFetchReport} disabled={loading}>
            {loading ? <Spinner className="size-3.5" /> : "Generate"}
          </Button>
        </div>
      </Card>

      {error && <Alert tone="danger">{error}</Alert>}

      {loading && !report ? (
        <div className="flex justify-center py-16">
          <Spinner className="size-8" />
        </div>
      ) : report ? (
        <div className="space-y-6">
          {/* Executive Summary Banner */}
          <Card className="p-5 bg-surface-muted/60 border-primary/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="size-5 text-primary" aria-hidden="true" />
                <h3 className="font-semibold text-foreground text-sm">
                  Executive Briefing: Week of {report.week_start_date} to {report.week_end_date}
                </h3>
              </div>
              <Badge tone="success">Verified Household Activity</Badge>
            </div>
            <p className="text-sm text-foreground/90 leading-relaxed font-medium">
              Your household completed {plansCount} scheduled daily routine plans and supported{" "}
              {initiativesCount} community clean-air actions this week.
            </p>
          </Card>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Metric
              label="Inversion Hours Shifted"
              value={`${inversionHours} hrs`}
              hint="High-smog morning exposure rescheduled"
            />
            <Metric
              label="Estimated CO₂ Avoided"
              value={`${co2Avoided} kg`}
              hint="Public transit & active mobility shifts"
            />
            <Metric
              label="Daily Plans Completed"
              value={plansCount}
              hint="Optimized routines against diurnal curve"
            />
            <Metric
              label="Initiatives Supported"
              value={initiativesCount}
              hint="Local neighborhood clean air actions"
            />
          </div>

          {/* Highlights & Next Week Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                Household Achievements This Week
              </div>
              {report.highlights.length > 0 ? (
                <ul className="space-y-2 text-xs text-foreground/80 list-disc list-inside">
                  {report.highlights.map((h, i) => (
                    <li key={i} className="leading-relaxed">
                      {h}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">
                  Keep recording your commute options and daily routines to log your impact.
                </p>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                <ShieldAlert className="size-4 text-primary" aria-hidden="true" />
                Winter Smog Preparation
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Continue checking morning ventilation windows and aligning outdoor exercise with
                midday dispersion hours to sustain low personal exposure.
              </p>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="p-10 text-center text-muted">
          Click &ldquo;Generate&rdquo; above to compute and inspect your weekly air intelligence
          report.
        </Card>
      )}
    </div>
  );
}
