import React from "react";
import { Cloud, Droplets, Thermometer, Wind } from "lucide-react";
import type { WeatherSummary } from "@/lib/api/types";

interface WeatherSummaryCardProps {
  weather: WeatherSummary | null | undefined;
}

export function WeatherSummaryCard({ weather }: WeatherSummaryCardProps) {
  if (!weather) {
    return (
      <div className="rounded-lg border border-border/80 bg-surface p-4 text-xs text-muted">
        Live weather observations currently unavailable for this location.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border/80 bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between pb-3 border-b border-border/60">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Cloud className="h-4 w-4 text-primary" />
          Current Meteorological Conditions
        </h3>
        <span className="text-[11px] text-muted">Open-Meteo High-Resolution Model</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
        <div className="flex items-center gap-2">
          <Thermometer className="h-4 w-4 text-warning" />
          <div>
            <div className="text-xs text-muted">Temperature</div>
            <div className="text-sm font-bold text-foreground">
              {weather.temperature_c !== null ? `${weather.temperature_c}°C` : "—"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-info" />
          <div>
            <div className="text-xs text-muted">Humidity</div>
            <div className="text-sm font-bold text-foreground">
              {weather.relative_humidity_pct !== null ? `${weather.relative_humidity_pct}%` : "—"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Wind className="h-4 w-4 text-primary" />
          <div>
            <div className="text-xs text-muted">Wind Speed</div>
            <div className="text-sm font-bold text-foreground">
              {weather.wind_speed_kmh !== null ? `${weather.wind_speed_kmh} km/h` : "—"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-4 w-4 flex items-center justify-center font-bold text-xs text-muted">
            °
          </div>
          <div>
            <div className="text-xs text-muted">Precipitation</div>
            <div className="text-sm font-bold text-foreground">
              {weather.precipitation_mm !== null ? `${weather.precipitation_mm} mm` : "—"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
