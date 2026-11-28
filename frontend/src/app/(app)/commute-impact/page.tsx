"use client";

import { useState } from "react";
import { CommuteComparator } from "@/features/commute-impact/commute-comparator";
import { ExposureSimulator } from "@/features/commute-impact/exposure-simulator";
import { Activity, Car, Leaf } from "lucide-react";

type TabId = "commute" | "exposure";

export default function CommuteImpactPage() {
  const [activeTab, setActiveTab] = useState<TabId>("commute");

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="border-b border-border/80 pb-4">
        <div className="flex items-center gap-2.5">
          <Leaf className="w-6 h-6 text-primary" />
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Pollution Exposure & Commute Impact Simulator
          </h1>
        </div>
        <p className="text-sm text-muted mt-1.5 max-w-2xl leading-relaxed">
          Evidence-based calculations for commute modal-shift emissions, fuel and fare savings, and
          integrated daily particulate exposure proxies.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center border-b border-border space-x-1">
        <button
          type="button"
          onClick={() => setActiveTab("commute")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "commute"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          <Car className="w-4 h-4" />
          Commute Modal Shift
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("exposure")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "exposure"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          <Activity className="w-4 h-4" />
          Exposure Proxy Simulator
        </button>
      </div>

      <div>
        {activeTab === "commute" && <CommuteComparator />}
        {activeTab === "exposure" && <ExposureSimulator />}
      </div>
    </div>
  );
}
