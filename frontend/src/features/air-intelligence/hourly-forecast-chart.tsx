"use client";

import React, { useState } from "react";
import type { HourlyForecastPoint } from "@/lib/api/types";

interface HourlyForecastChartProps {
  points: HourlyForecastPoint[];
}

export function HourlyForecastChart({ points }: HourlyForecastChartProps) {
  const [showTable, setShowTable] = useState(false);

  // Take the first 24 hours
  const displayPoints = points.slice(0, 24);

  if (displayPoints.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        No hourly air-quality forecast points currently available for this location.
      </div>
    );
  }

  // Calculate max PM2.5 for scaling
  const pm25Values = displayPoints
    .map((p) => p.pm2_5)
    .filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(v));
  const maxVal = Math.max(100, ...(pm25Values.length > 0 ? pm25Values : [100]));
  const chartHeight = 160;
  const chartWidth = 720;
  const paddingX = 40;
  const paddingY = 25;
  const availableWidth = chartWidth - paddingX * 2;
  const availableHeight = chartHeight - paddingY * 2;

  // Build SVG points for PM2.5 line
  const coordinates = displayPoints.map((pt, idx) => {
    const x = paddingX + (idx / Math.max(1, displayPoints.length - 1)) * availableWidth;
    const val = pt.pm2_5 ?? 0;
    const y = chartHeight - paddingY - (val / maxVal) * availableHeight;
    return { x, y, pt, val };
  });

  const pathD = coordinates
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaD = `${pathD} L ${coordinates[coordinates.length - 1]!.x.toFixed(1)} ${(chartHeight - paddingY).toFixed(1)} L ${coordinates[0]!.x.toFixed(1)} ${(chartHeight - paddingY).toFixed(1)} Z`;

  // CPCB 24-hour advisory threshold (60 ug/m3)
  const cpcbThresholdUg = 60;
  const standardY = chartHeight - paddingY - (cpcbThresholdUg / maxVal) * availableHeight;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-foreground">
            24-Hour PM2.5 Hourly Forecast Trend (CAMS Global Model)
          </h3>
          <p className="text-xs text-muted-foreground">
            Forecasted 1-hour spot concentrations in µg/m³. Red dashed line indicates CPCB 24-hr
            standard (60 µg/m³) for daily average reference; hourly spot values naturally fluctuate
            around daily means.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable(!showTable)}
          className="text-xs text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {showTable ? "View Chart" : "View Data Table"}
        </button>
      </div>

      {!showTable ? (
        <div
          className="w-full overflow-x-auto rounded-lg border border-border bg-card p-3"
          role="img"
          aria-label="24-hour forecasted PM2.5 concentration line chart"
        >
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto min-w-[500px]"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="pm25Gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(239, 68, 68)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="rgb(239, 68, 68)" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            <line
              x1={paddingX}
              y1={chartHeight - paddingY}
              x2={chartWidth - paddingX}
              y2={chartHeight - paddingY}
              stroke="currentColor"
              className="text-border"
              strokeWidth="1"
            />
            <line
              x1={paddingX}
              y1={paddingY}
              x2={chartWidth - paddingX}
              y2={paddingY}
              stroke="currentColor"
              className="text-border/40"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Standard 60 µg/m³ threshold line */}
            {standardY >= paddingY && standardY <= chartHeight - paddingY ? (
              <g>
                <line
                  x1={paddingX}
                  y1={standardY}
                  x2={chartWidth - paddingX}
                  y2={standardY}
                  stroke="rgb(239, 68, 68)"
                  strokeWidth="1.5"
                  strokeDasharray="5 3"
                />
                <text
                  x={chartWidth - paddingX}
                  y={standardY - 4}
                  textAnchor="end"
                  className="fill-red-500 text-[10px] font-semibold"
                >
                  CPCB 24-hr Standard (60 µg/m³ - daily ref)
                </text>
              </g>
            ) : null}

            {/* Fill Area */}
            <path d={areaD} fill="url(#pm25Gradient)" />

            {/* Trend Line */}
            <path
              d={pathD}
              fill="none"
              stroke="rgb(239, 68, 68)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Data points and labels */}
            {coordinates.map((c, i) => {
              // Only label every 4th hour
              const showLabel = i % 4 === 0 || i === coordinates.length - 1;
              const dateObj = new Date(c.pt.valid_at);
              const hourLabel = dateObj.toLocaleTimeString("en-IN", {
                hour: "numeric",
                hour12: true,
                timeZone: "Asia/Kolkata",
              });

              return (
                <g key={c.pt.valid_at}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={showLabel ? 3.5 : 2}
                    className="fill-card stroke-red-500"
                    strokeWidth="2"
                  />
                  {showLabel ? (
                    <text
                      x={c.x}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[10px]"
                    >
                      {hourLabel}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground border-b border-border">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Time (IST)
                </th>
                <th scope="col" className="px-3 py-2">
                  PM2.5 (µg/m³)
                </th>
                <th scope="col" className="px-3 py-2">
                  PM10 (µg/m³)
                </th>
                <th scope="col" className="px-3 py-2">
                  NO₂ (µg/m³)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {displayPoints.map((p) => {
                const dateObj = new Date(p.valid_at);
                const timeStr = dateObj.toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                });
                return (
                  <tr key={p.valid_at} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-medium">{timeStr}</td>
                    <td className="px-3 py-2 font-semibold text-foreground">
                      {p.pm2_5 !== null && p.pm2_5 !== undefined ? p.pm2_5.toFixed(1) : "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {p.pm10 !== null && p.pm10 !== undefined ? p.pm10.toFixed(1) : "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {p.no2 !== null && p.no2 !== undefined ? p.no2.toFixed(1) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
