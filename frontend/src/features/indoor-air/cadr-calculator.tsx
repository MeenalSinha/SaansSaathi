"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PurifierAdequacy } from "@/lib/api/types";

interface CADRCalculatorProps {
  onSaveToProfile?: (roomData: {
    length_m: number;
    width_m: number;
    height_m: number;
    target_ach: number;
    purifier_cadr_cmh?: number;
  }) => void;
}

export function CADRCalculator({ onSaveToProfile }: CADRCalculatorProps) {
  const [unit, setUnit] = useState<"meters" | "feet">("meters");
  const [length, setLength] = useState<number>(4.0);
  const [width, setWidth] = useState<number>(3.5);
  const [height, setHeight] = useState<number>(2.8);
  const [targetAch, setTargetAch] = useState<number>(5.0);
  const [purifierCadr, setPurifierCadr] = useState<string>("");

  // Convert to meters if input is feet
  const toMeters = (val: number) => (unit === "feet" ? val * 0.3048 : val);
  const lengthM = toMeters(length);
  const widthM = toMeters(width);
  const heightM = toMeters(height);

  const volumeM3 = Math.round(lengthM * widthM * heightM * 100) / 100;
  const recommendedCadrCmh = Math.round(volumeM3 * targetAch * 10) / 10;
  const recommendedCadrCfm = Math.round((recommendedCadrCmh / 1.699) * 10) / 10;

  const ratedCadr = purifierCadr.trim() ? parseFloat(purifierCadr) : null;
  const effectiveAch =
    ratedCadr && volumeM3 > 0 ? Math.round((ratedCadr / volumeM3) * 100) / 100 : null;

  let adequacy: PurifierAdequacy = "not_specified";
  if (effectiveAch !== null && targetAch > 0) {
    const ratio = effectiveAch / targetAch;
    if (ratio >= 0.95) {
      adequacy = "adequate";
    } else if (ratio >= 0.7) {
      adequacy = "marginal";
    } else {
      adequacy = "undersized";
    }
  }

  const getAdequacyBadge = () => {
    switch (adequacy) {
      case "adequate":
        return <Badge tone="success">Adequate Coverage ({effectiveAch} ACH)</Badge>;
      case "marginal":
        return <Badge tone="warning">Marginal ({effectiveAch} ACH - Needs Higher Speed)</Badge>;
      case "undersized":
        return <Badge tone="danger">Undersized ({effectiveAch} ACH - Add 2nd Unit)</Badge>;
      default:
        return <Badge tone="neutral">Enter Purifier CADR to Evaluate</Badge>;
    }
  };

  const handleUnitToggle = (newUnit: "meters" | "feet") => {
    if (newUnit === unit) return;
    if (newUnit === "feet") {
      setLength(Math.round(length * 3.28084 * 10) / 10);
      setWidth(Math.round(width * 3.28084 * 10) / 10);
      setHeight(Math.round(height * 3.28084 * 10) / 10);
    } else {
      setLength(Math.round(length * 0.3048 * 10) / 10);
      setWidth(Math.round(width * 0.3048 * 10) / 10);
      setHeight(Math.round(height * 0.3048 * 10) / 10);
    }
    setUnit(newUnit);
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold text-foreground font-serif">
              Room CADR Sizing Calculator
            </h3>
            <p className="text-sm text-muted">
              Size your air purifier to achieve clean indoor air based on AHAM AC-1 and EPA
              standards.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-lg border border-border self-start">
            <button
              type="button"
              onClick={() => handleUnitToggle("meters")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                unit === "meters"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Meters (m)
            </button>
            <button
              type="button"
              onClick={() => handleUnitToggle("feet")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                unit === "feet"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Feet (ft)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Length ({unit === "meters" ? "m" : "ft"})
            </label>
            <Input
              type="number"
              step="0.1"
              min="0.5"
              max="50"
              value={length}
              onChange={(e) => setLength(parseFloat(e.target.value) || 0)}
              aria-label="Room length"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Width ({unit === "meters" ? "m" : "ft"})
            </label>
            <Input
              type="number"
              step="0.1"
              min="0.5"
              max="50"
              value={width}
              onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
              aria-label="Room width"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Ceiling Height ({unit === "meters" ? "m" : "ft"})
            </label>
            <Input
              type="number"
              step="0.1"
              min="1"
              max="15"
              value={height}
              onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
              aria-label="Room height"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Target Air Changes per Hour (ACH)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="2"
                max="8"
                step="0.5"
                value={targetAch}
                onChange={(e) => setTargetAch(parseFloat(e.target.value))}
                className="w-full accent-primary"
              />
              <span className="text-sm font-bold w-12 text-right">{targetAch} ACH</span>
            </div>
            <p className="text-xs text-muted mt-1">
              Delhi NCR winter guidance: 4.0 - 5.0 ACH for effective PM2.5 filtration.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Your Air Purifier CADR (m³/h, optional)
            </label>
            <Input
              type="number"
              placeholder="e.g. 260"
              value={purifierCadr}
              onChange={(e) => setPurifierCadr(e.target.value)}
              aria-label="Purifier CADR"
            />
            <p className="text-xs text-muted mt-1">
              Find this on your purifier label or manual (Clean Air Delivery Rate).
            </p>
          </div>
        </div>

        {/* Calculation Output Box */}
        <div className="mt-6 p-4 rounded-xl bg-surface-raised border border-border space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-3 bg-surface rounded-lg border border-border">
              <div className="text-xs text-muted">Room Volume</div>
              <div className="text-lg font-bold text-foreground mt-1">{volumeM3} m³</div>
            </div>
            <div className="p-3 bg-surface rounded-lg border border-border">
              <div className="text-xs text-muted">Recommended CADR</div>
              <div className="text-lg font-bold text-primary mt-1">{recommendedCadrCmh} m³/h</div>
              <div className="text-xs text-muted">({recommendedCadrCfm} CFM)</div>
            </div>
            <div className="p-3 bg-surface rounded-lg border border-border">
              <div className="text-xs text-muted">Target Turnover</div>
              <div className="text-lg font-bold text-foreground mt-1">{targetAch} ACH</div>
            </div>
            <div className="p-3 bg-surface rounded-lg border border-border flex flex-col justify-center items-center">
              <div className="text-xs text-muted mb-1">Sizing Adequacy</div>
              {getAdequacyBadge()}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-2 text-xs text-muted">
            <span>Standard: AHAM AC-1 / EPA Room Volume × Target ACH</span>
            {onSaveToProfile && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onSaveToProfile({
                    length_m: lengthM,
                    width_m: widthM,
                    height_m: heightM,
                    target_ach: targetAch,
                    purifier_cadr_cmh: ratedCadr ?? undefined,
                  })
                }
              >
                Save as Room Profile
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
