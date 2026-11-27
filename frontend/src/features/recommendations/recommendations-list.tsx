import React from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import type { RecommendationItem } from "@/lib/api/types";
import { RecommendationCard } from "./recommendation-card";

interface RecommendationsListProps {
  recommendations: RecommendationItem[];
  rulesEvaluatedCount?: number;
  disclaimer?: string;
}

export function RecommendationsList({
  recommendations,
  rulesEvaluatedCount,
  disclaimer,
}: RecommendationsListProps) {
  if (recommendations.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground space-y-2">
        <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
        <div className="font-semibold text-foreground">Air Quality Within Acceptable Limits</div>
        <p className="text-xs">
          No critical household restrictions or exposure warnings currently triggered for your
          profile. Continue normal daily routines while monitoring conditions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground pb-1">
        <span>
          Showing <strong>{recommendations.length}</strong> active household recommendations
          {rulesEvaluatedCount
            ? ` (evaluated across ${rulesEvaluatedCount} deterministic rules)`
            : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <RecommendationCard key={rec.rule_id} recommendation={rec} />
        ))}
      </div>

      {disclaimer ? (
        <div className="rounded-md bg-muted/40 border border-border/60 p-3 text-xs text-muted-foreground flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
          <p className="leading-relaxed">{disclaimer}</p>
        </div>
      ) : null}
    </div>
  );
}
