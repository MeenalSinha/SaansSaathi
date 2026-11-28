"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CommunityInitiativeDomain, InitiativeActionType } from "@/lib/api/types";
import { Calendar, CheckCircle, Flag, HandHeart, Sparkles, Users } from "lucide-react";

interface Props {
  initiatives: CommunityInitiativeDomain[];
  onPledge: (initiativeId: string) => Promise<void>;
  isModeratorOrAdmin: boolean;
  onOpenCreateModal?: () => void;
}

const ACTION_LABELS: Record<InitiativeActionType, { label: string; icon: typeof Users }> = {
  carpool: { label: "Shared School & Office Carpooling", icon: Users },
  tree_canopy_wash: { label: "Roadside Tree Canopy Dust-Washing", icon: Sparkles },
  anti_idling: { label: "Anti-Idling School Gate Campaign", icon: Flag },
  cyclothon: { label: "Clean Air Cyclothon & Walking Drive", icon: Users },
  clean_cooking_advocacy: { label: "Clean Fuel & Induction Advocacy", icon: Sparkles },
  other: { label: "Community Clean Air Action", icon: HandHeart },
};

export function InitiativesList({
  initiatives,
  onPledge,
  isModeratorOrAdmin,
  onOpenCreateModal,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <HandHeart className="w-4 h-4 text-primary" />
            Collective Clean Air Initiatives
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Pledge participation with neighbours to reduce collective particulate emissions.
          </p>
        </div>

        {isModeratorOrAdmin && onOpenCreateModal && (
          <Button size="sm" onClick={onOpenCreateModal}>
            Launch Initiative
          </Button>
        )}
      </div>

      {initiatives.length === 0 ? (
        <Card className="p-8 text-center border-dashed bg-surface-raised">
          <p className="text-xs text-muted">
            No active collective initiatives scheduled yet. Check back soon or propose one!
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {initiatives.map((init) => {
            const meta = ACTION_LABELS[init.action_type] || {
              label: init.action_type,
              icon: HandHeart,
            };
            const ActionIcon = meta.icon;

            return (
              <Card
                key={init.id}
                className="p-5 space-y-4 bg-surface hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <Badge tone="info" className="flex items-center gap-1.5 px-2.5 py-0.5 text-xs">
                    <ActionIcon className="w-3.5 h-3.5" />
                    <span>{meta.label}</span>
                  </Badge>
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Target: {init.target_date}</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-foreground">{init.title}</h4>
                  <p className="text-xs text-foreground/80 mt-1 leading-relaxed">
                    {init.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Users className="w-4 h-4" />
                    <span>{init.pledge_count} Households Pledged</span>
                  </div>

                  {init.user_pledged ? (
                    <Badge tone="success" className="flex items-center gap-1 px-2.5 py-1 text-xs">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Pledged</span>
                    </Badge>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => onPledge(init.id)}>
                      Pledge Support
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
