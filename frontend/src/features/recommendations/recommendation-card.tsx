import React from "react";
import { AlertTriangle, CheckCircle2, FileText, Info } from "lucide-react";
import type { RecommendationItem } from "@/lib/api/types";

interface RecommendationCardProps {
  recommendation: RecommendationItem;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const urgencyStyles =
    {
      critical: "bg-danger-soft text-danger border-danger/30 font-semibold",
      high: "bg-warning-soft text-warning border-warning/30 font-semibold",
      moderate: "bg-amber-50 text-amber-950 border-amber-300 font-semibold",
      low: "bg-info-soft text-info border-info/30 font-semibold",
    }[recommendation.urgency.toLowerCase()] ?? "bg-surface-muted text-foreground border-border";

  return (
    <div className="flex flex-col justify-between rounded-lg border border-border/80 bg-surface p-5 shadow-card transition-all duration-fast hover:border-border-strong/60 space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] uppercase tracking-wider border ${urgencyStyles}`}
          >
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {recommendation.urgency} Urgency
          </span>
          <span className="text-[10px] font-semibold tracking-wider text-muted uppercase">
            {recommendation.category.replace("_", " ")}
          </span>
        </div>

        <h3 className="font-serif text-base font-bold text-foreground tracking-tight">
          {recommendation.headline}
        </h3>
        <p className="text-xs text-muted leading-relaxed">{recommendation.description}</p>
      </div>

      {/* Actionable Steps Checklist */}
      <div className="space-y-2 pt-2 border-t border-border/60">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground">
          Recommended Household Actions
        </h4>
        <ul className="space-y-1.5 text-xs text-foreground/90">
          {recommendation.actionable_steps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Limitations & Evidence */}
      <div className="space-y-2 pt-2 border-t border-border/40 text-[11px] text-muted">
        {recommendation.limitations ? (
          <div className="flex items-start gap-1.5 bg-surface-muted/50 p-2.5 rounded-md border border-border/60">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-muted" />
            <span className="leading-relaxed">
              <strong>Note:</strong> {recommendation.limitations}
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-1 text-[10px] text-muted">
          <FileText className="h-3 w-3" />
          <span>Evidence: {recommendation.evidence_sources.join(" · ")}</span>
        </div>
      </div>
    </div>
  );
}
