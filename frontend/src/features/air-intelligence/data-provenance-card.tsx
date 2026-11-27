import React from "react";
import { Clock, ShieldCheck } from "lucide-react";
import type { DataFreshness } from "@/lib/api/types";

interface DataProvenanceCardProps {
  freshness: DataFreshness;
  attributions: string[];
}

export function DataProvenanceCard({ freshness, attributions }: DataProvenanceCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-border/60">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Data Provenance & Freshness
        </h3>
        <div className="flex items-center gap-1.5 text-xs">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span
            className={`font-medium ${freshness.is_observation_stale ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}
          >
            {freshness.status_label}
            {freshness.observation_age_minutes !== null &&
            freshness.observation_age_minutes !== undefined
              ? ` (${freshness.observation_age_minutes}m ago)`
              : ""}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">Attributed Sources:</p>
        <ul className="list-disc pl-4 space-y-1">
          {attributions.map((attr, idx) => (
            <li key={idx} className="leading-relaxed">
              {attr}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
