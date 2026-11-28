"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { FamilyPriority, FamilyRecommendationCard, TargetGroup } from "@/lib/api/types";
import { AlertCircle, Baby, CheckCircle, Clock, Info, Shield, Users } from "lucide-react";

interface Props {
  card: FamilyRecommendationCard;
}

const GROUP_LABELS: Record<
  TargetGroup,
  { label: string; icon: typeof Users; tone: "neutral" | "warning" | "info" }
> = {
  children: { label: "Children & Infants", icon: Baby, tone: "warning" },
  older_adults: { label: "Older Adults", icon: Users, tone: "warning" },
  adults: { label: "Adult Commuters", icon: Users, tone: "neutral" },
  general_household: { label: "General Household", icon: Shield, tone: "info" },
};

const PRIORITY_TONES: Record<FamilyPriority, "danger" | "warning" | "info"> = {
  urgent: "danger",
  high: "warning",
  routine: "info",
};

export function FamilyCard({ card }: Props) {
  const grp = GROUP_LABELS[card.target_group] || {
    label: card.target_group,
    icon: Users,
    tone: "neutral",
  };
  const GroupIcon = grp.icon;
  const prioTone = PRIORITY_TONES[card.priority] || "info";

  return (
    <Card className="p-5 space-y-4 hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Badge tone={grp.tone} className="flex items-center gap-1.5 px-2.5 py-1 text-xs">
            <GroupIcon className="w-3.5 h-3.5" />
            <span>{grp.label}</span>
          </Badge>
          <Badge tone={prioTone} className="uppercase text-[10px] font-bold px-2 py-0.5">
            {card.priority}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <Clock className="w-3.5 h-3.5" />
          <span>Valid for {card.validity_hours}h</span>
        </div>
      </div>

      <div>
        <h4 className="text-base font-semibold text-foreground">{card.title}</h4>
        <p className="text-sm text-foreground/90 font-medium mt-1.5 bg-surface-raised p-3 rounded-lg border border-border">
          {card.action}
        </p>
      </div>

      <div className="space-y-2 text-xs">
        <div className="text-muted flex items-start gap-1.5">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>
            <strong>Health Context:</strong> {card.reason}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border/60 text-muted">
          <div>
            <span className="font-medium text-foreground">Trigger: </span>
            {card.trigger_condition}
          </div>
          <div>
            <span className="font-medium text-foreground">Observed: </span>
            {card.current_metric_summary}
          </div>
        </div>

        {card.limitations && (
          <div className="text-[11px] text-muted italic pt-1">
            <AlertCircle className="w-3 h-3 inline mr-1 text-warning" />
            {card.limitations}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted">
        <span>Source: {card.source_reference}</span>
        <span className="flex items-center gap-1 text-success">
          <CheckCircle className="w-3 h-3" /> Rule: {card.rule_id}
        </span>
      </div>
    </Card>
  );
}
