import React from "react";
import type { PollutantCard as PollutantCardType } from "@/lib/api/types";
import { getAqiColorTheme } from "./air-quality-badge";

interface PollutantCardProps {
  pollutant: PollutantCardType;
}

export function PollutantCard({ pollutant }: PollutantCardProps) {
  const theme = getAqiColorTheme(pollutant.sub_index);
  const isObs = pollutant.data_kind === "observation";

  return (
    <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-sm transition hover:border-foreground/20">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-foreground text-sm">{pollutant.display_name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {pollutant.averaging_period} average
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium uppercase tracking-wider ${
            isObs
              ? "bg-primary/10 text-primary border border-primary/20"
              : "bg-muted text-muted-foreground border border-border"
          }`}
        >
          {isObs ? "Observed" : "Model Forecast"}
        </span>
      </div>

      <div className="my-3 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-foreground">
          {pollutant.value !== null && pollutant.value !== undefined ? pollutant.value : "—"}
        </span>
        <span className="text-xs text-muted-foreground">{pollutant.unit}</span>
      </div>

      <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">CPCB Sub-Index:</span>
        {pollutant.sub_index !== null && pollutant.sub_index !== undefined ? (
          <span
            className={`font-semibold px-2 py-0.5 rounded-full border ${theme.bg} ${theme.text} ${theme.border}`}
          >
            {pollutant.sub_index} {pollutant.category ? `· ${pollutant.category}` : ""}
          </span>
        ) : (
          <span className="text-muted-foreground italic">Insufficient data</span>
        )}
      </div>
    </div>
  );
}
