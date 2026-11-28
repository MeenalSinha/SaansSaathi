"use client";

import { Check, Clock, RefreshCw, X, Shield, Calendar, ArrowRight } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api/endpoints";
import { getBrowserApi } from "@/lib/api/browser";
import type { ActivityItemDomain, DailyPlanDomain } from "@/lib/api/types";
import { DiurnalCurve } from "./diurnal-curve";
import { RescheduleModal } from "./reschedule-modal";

interface PlanTimelineProps {
  initialPlan: DailyPlanDomain;
  householdName: string;
}

function formatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return isoString;
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "accepted":
      return "bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold";
    case "completed":
      return "bg-teal-50 text-teal-900 border-teal-300 font-semibold";
    case "rescheduled":
      return "bg-purple-50 text-purple-900 border-purple-300 font-semibold";
    case "dismissed":
      return "bg-surface-muted text-muted border-border";
    default:
      return "bg-info-soft text-info border-info/30 font-semibold";
  }
}

function getPollutantCategoryBadge(cat: string | null): string {
  switch (cat?.toLowerCase()) {
    case "good":
    case "satisfactory":
      return "bg-emerald-50 text-emerald-900 border-emerald-300 border";
    case "moderate":
      return "bg-amber-50 text-amber-950 border-amber-300 border";
    case "poor":
      return "bg-orange-50 text-orange-950 border-orange-300 border";
    case "very poor":
      return "bg-rose-50 text-rose-950 border-rose-300 border";
    case "severe":
      return "bg-red-50 text-red-950 border-red-400 border font-bold";
    default:
      return "bg-surface-muted text-muted border border-border";
  }
}

export function PlanTimeline({ initialPlan, householdName }: PlanTimelineProps) {
  const [plan, setPlan] = React.useState<DailyPlanDomain>(initialPlan);
  const [loading, setLoading] = React.useState(false);
  const [rescheduleTarget, setRescheduleTarget] = React.useState<ActivityItemDomain | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const hourlyForecast = (plan.forecast_snapshot?.hourly_pm25 ?? {}) as Record<string, number>;

  async function handleRegenerate() {
    try {
      setLoading(true);
      setActionError(null);
      const client = getBrowserApi();
      const updated = await api.generateDailyPlan(client, { plan_date: plan.plan_date });
      setPlan(updated);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to regenerate daily plan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(activityId: string, newStatus: string) {
    try {
      setActionError(null);
      const client = getBrowserApi();
      const updatedItem = await api.updateActivityStatus(client, activityId, {
        action_status: newStatus as ActivityItemDomain["action_status"],
      });
      setPlan((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === activityId ? updatedItem : a)),
      }));
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to update activity status.");
    }
  }

  async function handleConfirmReschedule(activityId: string, newStart: string, newEnd: string) {
    const client = getBrowserApi();
    const updatedItem = await api.updateActivityStatus(client, activityId, {
      action_status: "rescheduled",
      suggested_start: newStart,
      suggested_end: newEnd,
    });
    setPlan((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => (a.id === activityId ? updatedItem : a)),
    }));
  }

  return (
    <div className="space-y-6">
      {/* Header controls & summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              {householdName}
            </span>
            <span className="text-xs text-muted">•</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Active Daily Routine
            </span>
          </div>
          <h2 className="text-xl font-bold text-foreground">
            Plan for{" "}
            {new Date(plan.plan_date).toLocaleDateString([], {
              weekday: "long",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={loading}
            onClick={handleRegenerate}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Regenerate Plan</span>
          </Button>
        </div>
      </div>

      {actionError && (
        <div
          className="rounded-md bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {/* Plan summary banner */}
      <div className="rounded-lg border border-border bg-surface-muted/50 p-4">
        <p className="text-sm text-foreground">{plan.summary}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
          <span>
            Context Hash:{" "}
            <code className="bg-surface px-1 py-0.5 rounded border border-border font-mono">
              {plan.input_context_hash.slice(0, 8)}
            </code>
          </span>
          <span>•</span>
          <span>{plan.activities.length} activity recommendations</span>
          <span>•</span>
          <span>Diurnal inversion protection active</span>
        </div>
      </div>

      {/* Diurnal forecast visualizer */}
      <DiurnalCurve hourlyPm25={hourlyForecast} />

      {/* Timeline Section */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Calendar className="size-4 text-primary" aria-hidden="true" />
          <span>Recommended Hourly Schedule</span>
        </h3>

        <div className="relative border-l-2 border-border ml-4 space-y-6 pl-6 pt-2">
          {plan.activities.map((activity) => {
            const hasShift =
              activity.original_time && activity.original_time !== activity.suggested_start;

            return (
              <div key={activity.id} className="relative group">
                {/* Node icon */}
                <div className="absolute -left-[31px] top-1 size-4 rounded-full border-2 border-surface bg-primary ring-2 ring-primary/20" />

                <Card className="border-border hover:shadow-subtle transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wide border ${getStatusBadgeClass(activity.action_status)}`}
                          >
                            {activity.action_status}
                          </span>
                          {activity.forecast_aqi_category && (
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${getPollutantCategoryBadge(activity.forecast_aqi_category)}`}
                            >
                              {activity.forecast_pm25
                                ? `${activity.forecast_pm25.toFixed(0)} µg/m³ · `
                                : ""}
                              {activity.forecast_aqi_category}
                            </span>
                          )}
                        </div>
                        <CardTitle className="text-base font-bold">{activity.title}</CardTitle>
                      </div>

                      {/* Time badges */}
                      <div className="text-right">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <Clock className="size-3.5 text-muted" aria-hidden="true" />
                          <span>
                            {formatTime(activity.suggested_start)} –{" "}
                            {formatTime(activity.suggested_end)}
                          </span>
                        </div>
                        {hasShift && (
                          <div className="text-[11px] text-muted flex items-center justify-end gap-1 mt-0.5">
                            <span className="line-through">
                              {formatTime(activity.original_time!)}
                            </span>
                            <ArrowRight className="size-3" aria-hidden="true" />
                            <span className="text-primary font-medium">Adjusted</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0">
                    <p className="text-sm text-foreground/90">{activity.description}</p>
                    <div className="rounded-md bg-surface-muted/60 p-3 text-xs text-foreground/80 border border-border/50">
                      <strong>Rationale:</strong> {activity.reason}
                    </div>

                    {activity.rule_id && (
                      <div className="flex items-center gap-1.5 text-[11px] text-muted">
                        <Shield className="size-3 text-primary" aria-hidden="true" />
                        <span>
                          Rule Citation:{" "}
                          <code className="font-mono text-primary font-semibold">
                            {activity.rule_id}
                          </code>
                        </span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                      {activity.action_status !== "accepted" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleStatusChange(activity.id, "accepted")}
                          className="text-xs flex items-center gap-1 text-emerald-700 hover:text-emerald-800"
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>Accept</span>
                        </Button>
                      )}

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setRescheduleTarget(activity)}
                        className="text-xs flex items-center gap-1"
                      >
                        <Clock className="size-3.5" aria-hidden="true" />
                        <span>Reschedule</span>
                      </Button>

                      {activity.action_status !== "completed" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleStatusChange(activity.id, "completed")}
                          className="text-xs flex items-center gap-1 text-teal-700 hover:text-teal-800"
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>Mark Done</span>
                        </Button>
                      )}

                      {activity.action_status !== "dismissed" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStatusChange(activity.id, "dismissed")}
                          className="text-xs text-muted hover:text-foreground flex items-center gap-1"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          <span>Dismiss</span>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reschedule modal */}
      <RescheduleModal
        activity={rescheduleTarget}
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        onConfirm={handleConfirmReschedule}
      />
    </div>
  );
}
