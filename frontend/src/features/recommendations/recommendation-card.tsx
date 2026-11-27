import React from "react";
import { AlertTriangle, CheckCircle2, FileText, Info } from "lucide-react";
import type { RecommendationItem } from "@/lib/api/types";

interface RecommendationCardProps {
  recommendation: RecommendationItem;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const urgencyStyles =
    {
      critical: "bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30",
      high: "bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30",
      moderate: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30",
      low: "bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30",
    }[recommendation.urgency.toLowerCase()] ?? "bg-muted text-muted-foreground border-border";

  return (
    <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-5 shadow-sm transition hover:border-foreground/20 space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border ${urgencyStyles}`}
          >
            <AlertTriangle className="h-3 w-3" />
            {recommendation.urgency} Urgency
          </span>
          <span className="text-[11px] font-mono text-muted-foreground uppercase">
            {recommendation.category.replace("_", " ")}
          </span>
        </div>

        <h3 className="text-base font-bold text-foreground tracking-tight">
          {recommendation.headline}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {recommendation.description}
        </p>
      </div>

      {/* Actionable Steps Checklist */}
      <div className="space-y-2 pt-2 border-t border-border/60">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
          Recommended Household Actions
        </h4>
        <ul className="space-y-1.5 text-xs text-foreground/90">
          {recommendation.actionable_steps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Limitations & Evidence */}
      <div className="space-y-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
        {recommendation.limitations ? (
          <div className="flex items-start gap-1.5 bg-muted/40 p-2 rounded border border-border/50">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-muted-foreground" />
            <span>
              <strong>Note:</strong> {recommendation.limitations}
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <FileText className="h-3 w-3" />
          <span>Evidence Sources: {recommendation.evidence_sources.join(" · ")}</span>
        </div>
      </div>
    </div>
  );
}
