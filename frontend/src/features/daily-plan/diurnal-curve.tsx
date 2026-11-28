"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DiurnalCurveProps {
  hourlyPm25: Record<string, number>;
}

function getAqiColor(pm25: number): { bg: string; text: string; label: string } {
  if (pm25 <= 60) return { bg: "bg-emerald-500", text: "text-emerald-700", label: "Good/Sat" };
  if (pm25 <= 90) return { bg: "bg-amber-400", text: "text-amber-700", label: "Moderate" };
  if (pm25 <= 120) return { bg: "bg-orange-500", text: "text-orange-700", label: "Poor" };
  if (pm25 <= 250) return { bg: "bg-rose-600", text: "text-rose-700", label: "Very Poor" };
  return { bg: "bg-purple-900", text: "text-purple-900", label: "Severe" };
}

export function DiurnalCurve({ hourlyPm25 }: DiurnalCurveProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const values = hours.map((h) => hourlyPm25[String(h)] ?? hourlyPm25[h] ?? 0);
  const maxVal = Math.max(...values, 250);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Diurnal PM2.5 Inversion Dynamics
          </CardTitle>
          <span className="text-xs text-muted">24-hour forecasted profile (µg/m³)</span>
        </div>
        <p className="text-xs text-muted">
          Delhi winter inversions spike early mornings (6–9 AM) and post-sunset (7–10 PM). Midday
          solar mixing (12–3 PM) provides the daily exposure minimum.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Visual Bar Chart */}
        <div
          role="img"
          aria-label="24-hour PM2.5 concentration bar chart"
          className="flex h-40 items-end gap-1 pt-4 border-b border-border"
        >
          {hours.map((h) => {
            const val = values[h] ?? 0;
            const heightPct = Math.min(100, Math.max(8, (val / maxVal) * 100));
            const { bg, label } = getAqiColor(val);
            const isMidday = h >= 12 && h <= 15;
            const isMorningPeak = h >= 6 && h <= 9;
            const isEveningPeak = h >= 19 && h <= 22;

            return (
              <div
                key={h}
                className="group relative flex flex-1 flex-col items-center h-full justify-end"
              >
                {/* Tooltip */}
                <div className="pointer-events-none absolute -top-12 z-20 hidden flex-col items-center rounded bg-slate-900 px-2 py-1 text-[10px] text-white shadow group-hover:flex whitespace-nowrap">
                  <span className="font-semibold">{h}:00</span>
                  <span>
                    {val.toFixed(0)} µg/m³ ({label})
                  </span>
                </div>

                {/* Highlight banner for inversion zones */}
                {isMidday && h === 13 && (
                  <span className="absolute -top-6 text-[9px] font-bold text-emerald-700 bg-emerald-100 rounded px-1 hidden md:block">
                    Lowest PM2.5
                  </span>
                )}
                {isMorningPeak && h === 7 && (
                  <span className="absolute -top-6 text-[9px] font-bold text-rose-700 bg-rose-100 rounded px-1 hidden md:block">
                    Inversion
                  </span>
                )}
                {isEveningPeak && h === 20 && (
                  <span className="absolute -top-6 text-[9px] font-bold text-rose-700 bg-rose-100 rounded px-1 hidden md:block">
                    Inversion
                  </span>
                )}

                {/* Bar */}
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t transition-all group-hover:opacity-80 ${bg} ${
                    isMidday ? "ring-2 ring-emerald-500/50" : ""
                  }`}
                />
                <span className="mt-1 text-[9px] text-muted">{h % 3 === 0 ? `${h}h` : ""}</span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-1">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>≤ 60 Good/Sat</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-amber-400" aria-hidden="true" />
              <span>61–90 Mod</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-orange-500" aria-hidden="true" />
              <span>91–120 Poor</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-rose-600" aria-hidden="true" />
              <span>121–250 Very Poor</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-purple-900" aria-hidden="true" />
              <span>&gt; 250 Severe</span>
            </span>
          </div>
          <span className="font-medium text-emerald-700">Recommended window: 12:00 – 15:00</span>
        </div>
      </CardContent>
    </Card>
  );
}
