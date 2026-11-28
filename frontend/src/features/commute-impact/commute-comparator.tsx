"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { TransportMode } from "@/lib/api/types";
import { ArrowRight, IndianRupee, Leaf, ShieldCheck, Wind } from "lucide-react";

const EMISSION_FACTORS: Record<
  TransportMode,
  { pm25_g_per_pkm: number; co2: number; cost: number; label: string }
> = {
  metro_rail: { pm25_g_per_pkm: 0.0005, co2: 14.2, cost: 2.5, label: "Delhi Metro Rail" },
  bus_electric: { pm25_g_per_pkm: 0.001, co2: 18.5, cost: 1.8, label: "Electric Bus (DTC)" },
  bus_cng: { pm25_g_per_pkm: 0.006, co2: 48.0, cost: 1.5, label: "CNG Bus" },
  car_petrol: { pm25_g_per_pkm: 0.025, co2: 142.0, cost: 8.5, label: "Petrol Car" },
  car_diesel: { pm25_g_per_pkm: 0.045, co2: 155.0, cost: 7.8, label: "Diesel Car" },
  car_cng: { pm25_g_per_pkm: 0.012, co2: 105.0, cost: 5.2, label: "CNG Car" },
  two_wheeler_petrol: { pm25_g_per_pkm: 0.035, co2: 42.0, cost: 2.6, label: "Petrol Two-Wheeler" },
  two_wheeler_electric: {
    pm25_g_per_pkm: 0.0008,
    co2: 12.0,
    cost: 0.6,
    label: "Electric Two-Wheeler",
  },
  auto_cng: { pm25_g_per_pkm: 0.018, co2: 68.0, cost: 4.5, label: "CNG Auto-Rickshaw" },
  bicycle: { pm25_g_per_pkm: 0.0, co2: 0.0, cost: 0.0, label: "Bicycle / Active" },
  walking: { pm25_g_per_pkm: 0.0, co2: 0.0, cost: 0.0, label: "Walking" },
};

export function CommuteComparator() {
  const [distanceKm, setDistanceKm] = useState<number>(15);
  const [tripsPerWeek, setTripsPerWeek] = useState<number>(10);
  const [baselineMode, setBaselineMode] = useState<TransportMode>("car_petrol");
  const [altMode, setAltMode] = useState<TransportMode>("metro_rail");

  const results = useMemo(() => {
    const annualKm = distanceKm * tripsPerWeek * 50;
    const base = EMISSION_FACTORS[baselineMode] || EMISSION_FACTORS.car_petrol;
    const alt = EMISSION_FACTORS[altMode] || EMISSION_FACTORS.metro_rail;

    const co2AvoidedKg = (annualKm * (base.co2 - alt.co2)) / 1000;
    const pm25AvoidedG = annualKm * (base.pm25_g_per_pkm - alt.pm25_g_per_pkm);
    const baseCost = annualKm * base.cost;
    const altCost = annualKm * alt.cost;
    const costSavings = baseCost - altCost;
    const co2ReductionPct = base.co2 > 0 ? Math.round(((base.co2 - alt.co2) / base.co2) * 100) : 0;

    return {
      annualKm: Math.round(annualKm),
      co2AvoidedKg: Math.round(co2AvoidedKg * 10) / 10,
      pm25AvoidedG: Math.round(pm25AvoidedG * 10) / 10,
      costSavings: Math.round(costSavings),
      co2ReductionPct,
      baseCost: Math.round(baseCost),
      altCost: Math.round(altCost),
    };
  }, [distanceKm, tripsPerWeek, baselineMode, altMode]);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Commute Modal Shift & Emissions Simulator
          </h3>
          <p className="text-sm text-muted">
            Evaluate annual tailpipe emissions avoided, fuel cost savings, and in-transit exposure
            reductions by switching to sustainable transit.
          </p>
        </div>

        {/* Input Parameters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-border mt-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              One-Way Distance (km)
            </label>
            <Input
              type="number"
              min="1"
              max="200"
              value={distanceKm}
              onChange={(e) => setDistanceKm(parseFloat(e.target.value) || 0)}
              aria-label="One-way commute distance"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              One-Way Trips / Week
            </label>
            <Input
              type="number"
              min="1"
              max="50"
              value={tripsPerWeek}
              onChange={(e) => setTripsPerWeek(parseInt(e.target.value) || 0)}
              aria-label="Trips per week"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Current Baseline Mode
            </label>
            <Select
              value={baselineMode}
              onChange={(e) => setBaselineMode(e.target.value as TransportMode)}
              aria-label="Baseline mode"
            >
              <option value="car_petrol">Petrol Car</option>
              <option value="car_diesel">Diesel Car</option>
              <option value="car_cng">CNG Car</option>
              <option value="two_wheeler_petrol">Petrol Two-Wheeler</option>
              <option value="auto_cng">CNG Auto-Rickshaw</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Alternative Shift Mode
            </label>
            <Select
              value={altMode}
              onChange={(e) => setAltMode(e.target.value as TransportMode)}
              aria-label="Alternative mode"
            >
              <option value="metro_rail">Delhi Metro Rail</option>
              <option value="bus_electric">Electric Bus (DTC)</option>
              <option value="bus_cng">CNG Bus</option>
              <option value="two_wheeler_electric">Electric Two-Wheeler</option>
              <option value="bicycle">Bicycle</option>
              <option value="walking">Walking</option>
            </Select>
          </div>
        </div>

        {/* Modal Shift Visual Pill */}
        <div className="flex items-center justify-center gap-3 py-4 my-2 text-xs font-medium">
          <Badge tone="neutral" className="px-3 py-1">
            {EMISSION_FACTORS[baselineMode].label}
          </Badge>
          <ArrowRight className="w-4 h-4 text-primary" />
          <Badge tone="success" className="px-3 py-1">
            {EMISSION_FACTORS[altMode].label}
          </Badge>
        </div>

        {/* Calculation Output Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-surface-raised border border-border text-center">
            <div className="flex items-center justify-center text-success mb-1">
              <Leaf className="w-5 h-5 mr-1" />
            </div>
            <div className="text-xs text-muted">
              {results.co2AvoidedKg >= 0 ? "Annual CO₂ Avoided" : "Annual CO₂ Added"}
            </div>
            <div
              className={`text-xl font-bold mt-1 ${
                results.co2AvoidedKg >= 0 ? "text-foreground" : "text-warning"
              }`}
            >
              {results.co2AvoidedKg >= 0
                ? `${results.co2AvoidedKg.toLocaleString()} kg`
                : `+${Math.abs(results.co2AvoidedKg).toLocaleString()} kg`}
            </div>
            <div className="text-[10px] text-muted mt-0.5">TERI GHG Factor</div>
          </div>

          <div className="p-4 rounded-xl bg-surface-raised border border-border text-center">
            <div className="flex items-center justify-center text-primary mb-1">
              <Wind className="w-5 h-5 mr-1" />
            </div>
            <div className="text-xs text-muted">
              {results.pm25AvoidedG >= 0 ? "PM2.5 Avoided" : "PM2.5 Added"}
            </div>
            <div
              className={`text-xl font-bold mt-1 ${
                results.pm25AvoidedG >= 0 ? "text-primary" : "text-warning"
              }`}
            >
              {results.pm25AvoidedG >= 0
                ? `${results.pm25AvoidedG.toLocaleString()} g`
                : `+${Math.abs(results.pm25AvoidedG).toLocaleString()} g`}
            </div>
            <div className="text-[10px] text-muted mt-0.5">Tailpipe Particulates</div>
          </div>

          <div className="p-4 rounded-xl bg-surface-raised border border-border text-center">
            <div className="flex items-center justify-center text-warning mb-1">
              <IndianRupee className="w-5 h-5 mr-0.5" />
            </div>
            <div className="text-xs text-muted">Annual Cost Savings</div>
            <div className="text-xl font-bold text-foreground mt-1">
              {results.costSavings >= 0
                ? `₹${results.costSavings.toLocaleString()}`
                : `-₹${Math.abs(results.costSavings).toLocaleString()}`}
            </div>
            <div className="text-[10px] text-muted mt-0.5">Fuel & Fare Differential</div>
          </div>

          <div className="p-4 rounded-xl bg-surface-raised border border-border text-center">
            <div className="flex items-center justify-center text-info mb-1">
              <ShieldCheck className="w-5 h-5 mr-1" />
            </div>
            <div className="text-xs text-muted">Carbon Intensity Shift</div>
            <div
              className={`text-xl font-bold mt-1 ${
                results.co2ReductionPct >= 0 ? "text-success" : "text-warning"
              }`}
            >
              {results.co2ReductionPct >= 0
                ? `-${results.co2ReductionPct}%`
                : `+${Math.abs(results.co2ReductionPct)}%`}
            </div>
            <div className="text-[10px] text-muted mt-0.5">Per-Passenger-km Basis</div>
          </div>
        </div>

        {/* Methodology Footer */}
        <div className="mt-6 pt-4 border-t border-border flex flex-col sm:flex-row justify-between items-center text-xs text-muted gap-2">
          <span>Emission Factors: CPCB & ARAI 2024 / DMRC Transit Baseline</span>
          <span>Annual Basis: {results.annualKm.toLocaleString()} passenger-km (50 weeks/yr)</span>
        </div>
      </Card>
    </div>
  );
}
