"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import type { BudgetTier, SourceControlGuidance } from "@/lib/api/types";
import { CheckCircle2, ShieldAlert } from "lucide-react";

interface SourceControlListProps {
  guidanceList: SourceControlGuidance[];
}

export function SourceControlList({ guidanceList }: SourceControlListProps) {
  const [selectedTier, setSelectedTier] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredGuidance = guidanceList.filter((item) => {
    if (selectedTier !== "all" && item.budget_tier !== selectedTier) return false;
    if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
    return true;
  });

  const getTierBadge = (tier: BudgetTier) => {
    switch (tier) {
      case "no_cost":
        return <Badge tone="success">No Cost</Badge>;
      case "affordable":
        return <Badge tone="info">Affordable</Badge>;
      case "higher_cost":
        return <Badge tone="neutral">Higher Cost</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Source Control & Sealing Guidance
          </h3>
          <p className="text-sm text-muted">
            Evidence-based household actions to eliminate indoor pollution at the source.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="text-xs"
            aria-label="Filter by budget tier"
          >
            <option value="all">All Budget Tiers</option>
            <option value="no_cost">No-Cost</option>
            <option value="affordable">Affordable</option>
            <option value="higher_cost">Higher Cost</option>
          </Select>

          <Select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            <option value="combustion">Combustion</option>
            <option value="cooking">Cooking</option>
            <option value="cleaning">Cleaning</option>
            <option value="filtration">Filtration & Sealing</option>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGuidance.map((item) => (
          <Card key={item.id} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h4 className="font-semibold text-foreground text-base">{item.title}</h4>
                {getTierBadge(item.budget_tier)}
              </div>

              <div className="p-3 rounded-lg bg-surface-muted/60 border border-border/80 text-xs text-foreground mb-3 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                <span>{item.impact_summary}</span>
              </div>

              <div className="space-y-1.5 mb-4">
                <span className="text-xs font-semibold text-foreground block mb-1">
                  Action Steps:
                </span>
                {item.action_steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-muted">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border mt-2 space-y-2">
              <div className="text-[11px] text-muted italic">
                <span className="font-medium not-italic">Scientific Basis: </span>
                {item.scientific_evidence}
              </div>

              <div className="flex flex-wrap gap-1">
                {item.applicable_rooms.map((room) => (
                  <span
                    key={room}
                    className="px-2 py-0.5 bg-surface-raised border border-border text-[10px] rounded text-muted capitalize"
                  >
                    {room.replace("_", " ")}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
