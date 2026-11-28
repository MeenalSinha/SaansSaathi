"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertCircle, Clock, Plus, Trash2 } from "lucide-react";

interface Segment {
  id: string;
  environment: string;
  durationHours: number;
  pm25_ug_m3: number;
}

const DEFAULT_SEGMENTS: Segment[] = [
  { id: "1", environment: "Outdoor Walking / Transit", durationHours: 2.0, pm25_ug_m3: 220.0 },
  {
    id: "2",
    environment: "Indoor Living (True HEPA Filtered)",
    durationHours: 12.0,
    pm25_ug_m3: 30.0,
  },
  { id: "3", environment: "Office / Workplace", durationHours: 8.0, pm25_ug_m3: 75.0 },
  { id: "4", environment: "Transit (Delhi Metro)", durationHours: 2.0, pm25_ug_m3: 45.0 },
];

export function ExposureSimulator() {
  const [segments, setSegments] = useState<Segment[]>(DEFAULT_SEGMENTS);
  const [ambientBaseline, setAmbientBaseline] = useState<number>(220);

  const handleAddSegment = () => {
    const newId = String(Date.now());
    setSegments((prev) => [
      ...prev,
      { id: newId, environment: "New Activity", durationHours: 1.0, pm25_ug_m3: 100.0 },
    ]);
  };

  const handleRemoveSegment = (id: string) => {
    setSegments((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdate = (id: string, field: keyof Segment, val: string | number) => {
    setSegments((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: val } : s)));
  };

  const stats = useMemo(() => {
    const totalHours = segments.reduce((acc, s) => acc + (s.durationHours || 0), 0);
    const totalExposure = segments.reduce(
      (acc, s) => acc + (s.durationHours || 0) * (s.pm25_ug_m3 || 0),
      0,
    );
    const twa = totalHours > 0 ? totalExposure / totalHours : 0;

    const unmitigatedExposure = totalHours * ambientBaseline;
    const savedProxy = Math.max(0, unmitigatedExposure - totalExposure);
    const savedPct = unmitigatedExposure > 0 ? (savedProxy / unmitigatedExposure) * 100 : 0;

    return {
      totalHours: Math.round(totalHours * 10) / 10,
      totalExposure: Math.round(totalExposure),
      twa: Math.round(twa * 10) / 10,
      unmitigatedExposure: Math.round(unmitigatedExposure),
      savedProxy: Math.round(savedProxy),
      savedPct: Math.round(savedPct * 10) / 10,
    };
  }, [segments, ambientBaseline]);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              Daily Particulate Exposure Proxy Simulator
            </h3>
            <p className="text-sm text-muted">
              Model your time-weighted exposure across micro-environments using the standard
              integral &Sigma; (C<sub>i</sub> &times; &Delta;t<sub>i</sub>).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            <span className="text-xs text-muted">Ambient Baseline:</span>
            <Input
              type="number"
              value={ambientBaseline}
              onChange={(e) => setAmbientBaseline(parseFloat(e.target.value) || 0)}
              className="w-24 text-xs"
              aria-label="Ambient PM2.5 baseline"
            />
            <span className="text-xs text-muted">µg/m³</span>
          </div>
        </div>

        {/* Segments List */}
        <div className="space-y-3 pt-4">
          <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-muted px-2">
            <div className="col-span-5 sm:col-span-6">Micro-Environment / Activity</div>
            <div className="col-span-3 sm:col-span-3">Duration (hours)</div>
            <div className="col-span-3 sm:col-span-2">PM2.5 (µg/m³)</div>
            <div className="col-span-1 text-center">Action</div>
          </div>

          {segments.map((seg) => (
            <div
              key={seg.id}
              className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-surface-raised border border-border"
            >
              <div className="col-span-5 sm:col-span-6">
                <Input
                  value={seg.environment}
                  onChange={(e) => handleUpdate(seg.id, "environment", e.target.value)}
                  className="text-xs"
                  aria-label="Environment name"
                />
              </div>

              <div className="col-span-3 sm:col-span-3">
                <Input
                  type="number"
                  step="0.5"
                  min="0.1"
                  max="24"
                  value={seg.durationHours}
                  onChange={(e) =>
                    handleUpdate(seg.id, "durationHours", parseFloat(e.target.value) || 0)
                  }
                  className="text-xs"
                  aria-label="Duration in hours"
                />
              </div>

              <div className="col-span-3 sm:col-span-2">
                <Input
                  type="number"
                  min="0"
                  max="1000"
                  value={seg.pm25_ug_m3}
                  onChange={(e) =>
                    handleUpdate(seg.id, "pm25_ug_m3", parseFloat(e.target.value) || 0)
                  }
                  className="text-xs"
                  aria-label="PM2.5 concentration"
                />
              </div>

              <div className="col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => handleRemoveSegment(seg.id)}
                  disabled={segments.length <= 1}
                  className="text-muted hover:text-danger p-1 disabled:opacity-30"
                  aria-label="Delete segment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <Button variant="secondary" size="sm" onClick={handleAddSegment}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add Micro-Environment
          </Button>
        </div>

        {/* Calculation Output Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-border mt-6 text-center">
          <div className="p-4 bg-surface-raised rounded-xl border border-border">
            <div className="text-xs text-muted flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Total Time
            </div>
            <div className="text-xl font-bold text-foreground mt-1">{stats.totalHours} hrs</div>
          </div>

          <div className="p-4 bg-surface-raised rounded-xl border border-border">
            <div className="text-xs text-muted">Integrated Exposure Proxy</div>
            <div className="text-xl font-bold text-primary mt-1">
              {stats.totalExposure.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted">&mu;g&middot;h/m&sup3;</div>
          </div>

          <div className="p-4 bg-surface-raised rounded-xl border border-border">
            <div className="text-xs text-muted">Time-Weighted Avg PM2.5</div>
            <div className="text-xl font-bold text-foreground mt-1">{stats.twa} &mu;g/m&sup3;</div>
            <div className="text-[10px] text-muted">Effective Daily Mean</div>
          </div>

          <div className="p-4 bg-surface-raised rounded-xl border border-border">
            <div className="text-xs text-muted">Exposure Avoided</div>
            <div className="text-xl font-bold text-success mt-1">-{stats.savedPct}%</div>
            <Badge tone="success" className="mt-1 text-[10px]">
              {stats.savedProxy.toLocaleString()} &mu;g&middot;h/m&sup3; saved
            </Badge>
          </div>
        </div>

        {/* Statutory Scientific Disclaimer */}
        <div className="mt-6 p-3 rounded-lg bg-surface-muted border border-border text-xs text-muted flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-muted shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <span className="font-semibold text-foreground">Scientific Methodology Note: </span>
            This calculation provides an environmental exposure-time proxy (&Sigma; C<sub>
              i
            </sub>{" "}
            &times; &Delta;t<sub>i</sub>) based on ambient particulate concentrations and activity
            duration. It does not measure individual internal clinical dosage, alveolar deposition,
            or personal lung function.
          </p>
        </div>
      </Card>
    </div>
  );
}
