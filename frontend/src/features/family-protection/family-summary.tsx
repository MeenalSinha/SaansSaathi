"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { FamilyProtectionSummary } from "@/lib/api/types";
import {
  Baby,
  CheckCircle2,
  ListOrdered,
  Settings2,
  Shield,
  ShieldAlert,
  Users,
  Wind,
} from "lucide-react";

interface Props {
  summary: FamilyProtectionSummary;
  onOpenPreferences: () => void;
}

export function FamilySummaryCard({ summary, onOpenPreferences }: Props) {
  const groups = summary.active_member_groups || {};

  return (
    <Card className="p-6 space-y-6 bg-surface border-border/80 shadow-card">
      {/* Header with Member Groups & Settings Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 font-serif">
            <Shield className="w-5 h-5 text-primary" />
            Family Protection Intelligence
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Precautionary air intelligence personalized for your household composition without
            medical disclosures.
          </p>
        </div>

        <button
          onClick={onOpenPreferences}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-surface hover:bg-surface-muted text-foreground transition-colors shadow-xs"
          aria-label="Edit household member group preferences"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Edit Group Preferences</span>
        </button>
      </div>

      {/* Composition & Atmospheric Status Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Active Member Groups */}
        <div className="p-4 rounded-xl bg-surface-muted/60 border border-border/80 space-y-2">
          <div className="text-xs font-medium text-muted flex items-center justify-between">
            <span>Household Composition</span>
            {summary.conservative_guidance_active && (
              <Badge tone="warning" className="text-[10px] px-2 py-0.5">
                Cautious Mode Active
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge tone="neutral" className="flex items-center gap-1.5 px-2.5 py-1 text-xs">
              <Users className="w-3.5 h-3.5" />
              <span>Adults: {groups["adults"] || 0}</span>
            </Badge>
            <Badge tone="warning" className="flex items-center gap-1.5 px-2.5 py-1 text-xs">
              <Baby className="w-3.5 h-3.5" />
              <span>Children: {groups["children"] || 0}</span>
            </Badge>
            <Badge tone="warning" className="flex items-center gap-1.5 px-2.5 py-1 text-xs">
              <Users className="w-3.5 h-3.5" />
              <span>Older Adults: {groups["older_adults"] || 0}</span>
            </Badge>
          </div>
        </div>

        {/* Environmental Snapshot */}
        <div className="p-4 rounded-xl bg-surface-raised border border-border space-y-2">
          <div className="text-xs font-medium text-muted">Current Atmospheric Baseline</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">
                AQI: {summary.aqi ?? "N/A"}
              </span>
              {summary.aqi_category && (
                <Badge tone="neutral" className="text-xs">
                  {summary.aqi_category}
                </Badge>
              )}
            </div>
            {summary.pm25 !== null && summary.pm25 !== undefined && (
              <div className="text-xs text-muted border-l border-border pl-4">
                PM2.5:{" "}
                <span className="font-semibold text-foreground">
                  {Math.round(summary.pm25)} µg/m³
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Today's Priorities Checklist */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-primary" />
          Today&apos;s Family Priorities
        </h4>

        {!summary.today_priorities || summary.today_priorities.length === 0 ? (
          <p className="text-xs text-muted italic">
            No urgent household precautions triggered under current air quality conditions.
          </p>
        ) : (
          <div className="space-y-2">
            {summary.today_priorities.map((priority: string, idx: number) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg bg-surface-raised border border-border text-xs text-foreground font-medium"
              >
                <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                <span>{priority}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Medical Boundary & Sources Footnote */}
      <div className="p-3.5 rounded-lg bg-surface-raised border border-border text-[11px] text-muted space-y-1">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <ShieldAlert className="w-3.5 h-3.5 text-warning" />
          <span>Non-Clinical Public Health Boundary</span>
        </div>
        <p>{summary.disclaimer}</p>
      </div>
    </Card>
  );
}
