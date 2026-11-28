"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type {
  FamilyPreferencesUpdate,
  FamilyProtectionSummary,
  FamilyRecommendationCard,
  TargetGroup,
} from "@/lib/api/types";
import { Baby, Filter, Shield, Users } from "lucide-react";
import { FamilyPreferencesModal } from "./family-preferences-modal";
import { FamilyCard } from "./family-recommendation-card";
import { FamilySummaryCard } from "./family-summary";

type FilterTab = "all" | TargetGroup;

export function FamilyProtectionView() {
  const [summary, setSummary] = useState<FamilyProtectionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [isPrefModalOpen, setIsPrefModalOpen] = useState(false);

  const client = getBrowserApi();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getFamilyProtection(client);
      setSummary(res);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load family protection intelligence",
      );
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpdatePreferences = async (payload: FamilyPreferencesUpdate) => {
    await api.updateFamilyPreferences(client, payload);
    await loadData();
  };

  const allCards = useMemo(() => {
    if (!summary || !summary.group_recommendations) return [];
    const list: FamilyRecommendationCard[] = [];
    Object.values(summary.group_recommendations).forEach((groupList) => {
      list.push(...groupList);
    });
    return list;
  }, [summary]);

  const filteredCards = useMemo(() => {
    if (activeTab === "all") return allCards;
    return allCards.filter((c) => c.target_group === activeTab);
  }, [allCards, activeTab]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Spinner />
        <p className="text-sm text-muted">Loading family protection intelligence...</p>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <Alert tone="danger" title="Unable to Load Family Protection">
        {error || "No family protection data available. Please verify household setup."}
      </Alert>
    );
  }

  const childrenCount = summary.active_member_groups["children"] ?? 0;
  const olderAdultsCount = summary.active_member_groups["older_adults"] ?? 0;

  return (
    <div className="space-y-6">
      {/* Overview & Priorities Summary Card */}
      <FamilySummaryCard summary={summary} onOpenPreferences={() => setIsPrefModalOpen(true)} />

      {/* Target Group Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Filter className="w-4 h-4 text-primary" />
          <span>Filter by Household Group:</span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
              activeTab === "all"
                ? "bg-primary text-primary-contrast"
                : "bg-surface-raised border border-border text-foreground hover:bg-surface-muted"
            }`}
          >
            All Guidance ({allCards.length})
          </button>

          {childrenCount > 0 && (
            <button
              role="tab"
              aria-selected={activeTab === "children"}
              onClick={() => setActiveTab("children")}
              className={`flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                activeTab === "children"
                  ? "bg-primary text-primary-contrast"
                  : "bg-surface-raised border border-border text-foreground hover:bg-surface-muted"
              }`}
            >
              <Baby className="w-3 h-3" />
              <span>Children ({summary.group_recommendations["children"]?.length || 0})</span>
            </button>
          )}

          {olderAdultsCount > 0 && (
            <button
              role="tab"
              aria-selected={activeTab === "older_adults"}
              onClick={() => setActiveTab("older_adults")}
              className={`flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                activeTab === "older_adults"
                  ? "bg-primary text-primary-contrast"
                  : "bg-surface-raised border border-border text-foreground hover:bg-surface-muted"
              }`}
            >
              <Users className="w-3 h-3" />
              <span>
                Older Adults ({summary.group_recommendations["older_adults"]?.length || 0})
              </span>
            </button>
          )}

          <button
            role="tab"
            aria-selected={activeTab === "general_household"}
            onClick={() => setActiveTab("general_household")}
            className={`flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
              activeTab === "general_household"
                ? "bg-primary text-primary-contrast"
                : "bg-surface-raised border border-border text-foreground hover:bg-surface-muted"
            }`}
          >
            <Shield className="w-3 h-3" />
            <span>General ({summary.group_recommendations["general_household"]?.length || 0})</span>
          </button>
        </div>
      </div>

      {/* Recommendations Card Grid */}
      {filteredCards.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-border bg-surface-raised">
          <p className="text-xs text-muted">
            No specific recommendations generated for this category under current air conditions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCards.map((card) => (
            <FamilyCard key={card.id} card={card} />
          ))}
        </div>
      )}

      {/* Preferences Modal */}
      <FamilyPreferencesModal
        summary={summary}
        isOpen={isPrefModalOpen}
        onClose={() => setIsPrefModalOpen(false)}
        onSave={handleUpdatePreferences}
      />
    </div>
  );
}
