import React from "react";
import { Info, MapPin } from "lucide-react";
import type { StationInfo } from "@/lib/api/types";

interface StationInformationCardProps {
  station: StationInfo;
}

export function StationInformationCard({ station }: StationInformationCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-border/60">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-primary" />
          Nearest Official Monitoring Station
        </h3>
        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
          {station.approximate_distance_km !== null && station.approximate_distance_km !== undefined
            ? `~${station.approximate_distance_km.toFixed(1)} km away`
            : "Distance approximate"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-muted-foreground">Station Name: </span>
          <span className="font-semibold text-foreground">{station.station_name}</span>
        </div>
        <div>
          <span className="text-muted-foreground">City / Network: </span>
          <span className="font-semibold text-foreground">{station.city} (CPCB / CAAQMS)</span>
        </div>
      </div>

      {/* Mandatory Station Disclaimer */}
      <div className="rounded-md bg-muted/60 border border-border/80 p-2.5 text-xs text-muted-foreground flex items-start gap-2">
        <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Station Caveat:</strong> A monitoring station&apos;s reading represents ambient
          air measured at that specific physical station. It is not necessarily the exact air
          quality inside your home or on your immediate street, which can vary with local traffic,
          indoor ventilation, and elevation.
        </p>
      </div>
    </div>
  );
}
