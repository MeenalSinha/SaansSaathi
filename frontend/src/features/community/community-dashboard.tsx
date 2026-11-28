"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type {
  CommunityDashboardSummary,
  CommunityGroupDomain,
  CommunityReportDomain,
  CreateReportRequest,
  ModerateReportRequest,
} from "@/lib/api/types";
import { Building2, Plus, Shield } from "lucide-react";
import { InitiativesList } from "./initiatives-list";
import { ModerationQueueView } from "./moderation-view";
import { ReportFormModal } from "./report-form";

type TabId = "overview" | "initiatives" | "moderation";

export function CommunityDashboard() {
  const [activeGroup, setActiveGroup] = useState<CommunityGroupDomain | null>(null);
  const [summary, setSummary] = useState<CommunityDashboardSummary | null>(null);
  const [pendingReports, setPendingReports] = useState<CommunityReportDomain[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const client = getBrowserApi();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const groupList = await api.listCommunityGroups(client);

      if (groupList.length > 0 && groupList[0]) {
        const target: CommunityGroupDomain = groupList[0];
        setActiveGroup(target);
        const [dashRes, pendingRes] = await Promise.all([
          api.getCommunityDashboard(client, target.id),
          api.listCommunityReports(client, target.id, "pending_review").catch(() => []),
        ]);
        setSummary(dashRes);
        setPendingReports(pendingRes);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load community intelligence");
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePledge = async (initiativeId: string) => {
    await api.pledgeCommunityInitiative(client, { initiative_id: initiativeId });
    if (activeGroup) {
      const dashRes = await api.getCommunityDashboard(client, activeGroup.id);
      setSummary(dashRes);
    }
  };

  const handleCreateReport = async (data: CreateReportRequest) => {
    await api.createCommunityReport(client, data);
    if (activeGroup) {
      const [dashRes, pendingRes] = await Promise.all([
        api.getCommunityDashboard(client, activeGroup.id),
        api.listCommunityReports(client, activeGroup.id, "pending_review").catch(() => []),
      ]);
      setSummary(dashRes);
      setPendingReports(pendingRes);
    }
  };

  const handleModerate = async (reportId: string, payload: ModerateReportRequest) => {
    await api.moderateCommunityReport(client, reportId, payload);
    if (activeGroup) {
      const [dashRes, pendingRes] = await Promise.all([
        api.getCommunityDashboard(client, activeGroup.id),
        api.listCommunityReports(client, activeGroup.id, "pending_review").catch(() => []),
      ]);
      setSummary(dashRes);
      setPendingReports(pendingRes);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Spinner />
        <p className="text-sm text-muted">Loading community air intelligence...</p>
      </div>
    );
  }

  if (error || !activeGroup || !summary) {
    return (
      <Alert tone="danger" title="Unable to Load Community Intelligence">
        {error || "No active community collective available."}
      </Alert>
    );
  }

  const isModeratorOrAdmin =
    summary.current_user_role === "moderator" || summary.current_user_role === "admin";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="p-6 space-y-5 bg-surface border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold text-foreground">{activeGroup.name}</h2>
              {summary.current_user_role && (
                <Badge tone="info" className="uppercase text-[10px]">
                  {summary.current_user_role}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted mt-1 max-w-2xl">{activeGroup.description}</p>
          </div>

          <Button onClick={() => setIsReportModalOpen(true)} className="shrink-0">
            <Plus className="w-4 h-4 mr-1.5" />
            Report Pollution
          </Button>
        </div>

        {/* Community Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-surface-raised border border-border">
            <div className="text-[11px] text-muted font-medium">Collective Members</div>
            <div className="text-lg font-bold text-foreground mt-0.5">{summary.member_count}</div>
          </div>
          <div className="p-3 rounded-lg bg-surface-raised border border-border">
            <div className="text-[11px] text-muted font-medium">Locality</div>
            <div className="text-xs font-bold text-foreground mt-1 truncate">
              {activeGroup.locality}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-surface-raised border border-border">
            <div className="text-[11px] text-muted font-medium">Active Initiatives</div>
            <div className="text-lg font-bold text-foreground mt-0.5">
              {summary.active_initiatives.length}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-surface-raised border border-border">
            <div className="text-[11px] text-muted font-medium">Approved Reports</div>
            <div className="text-lg font-bold text-foreground mt-0.5">
              {summary.recent_approved_reports.length}
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "overview"
              ? "bg-primary text-primary-foreground"
              : "text-muted hover:text-foreground hover:bg-surface-muted"
          }`}
        >
          Recent Pollution Reports ({summary.recent_approved_reports.length})
        </button>
        <button
          onClick={() => setActiveTab("initiatives")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "initiatives"
              ? "bg-primary text-primary-foreground"
              : "text-muted hover:text-foreground hover:bg-surface-muted"
          }`}
        >
          Clean Air Initiatives ({summary.active_initiatives.length})
        </button>

        {isModeratorOrAdmin && (
          <button
            onClick={() => setActiveTab("moderation")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "moderation"
                ? "bg-warning text-primary-foreground"
                : "text-muted hover:text-foreground hover:bg-surface-muted"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Moderation Queue ({pendingReports.length})</span>
          </button>
        )}
      </div>

      {/* Tab Panels */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {summary.recent_approved_reports.length === 0 ? (
            <Card className="p-8 text-center border-dashed bg-surface-raised">
              <p className="text-xs text-muted">
                No active pollution reports approved in this neighbourhood. If you observe open
                waste burning or construction dust, submit a report above!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summary.recent_approved_reports.map((report) => (
                <Card
                  key={report.id}
                  className="p-4 space-y-3 bg-surface hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <Badge tone="warning" className="text-xs uppercase">
                      {report.category.replace("_", " ")}
                    </Badge>
                    <span className="text-[11px] text-muted">
                      {new Date(report.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      Locality: {report.coarse_locality}
                    </h4>
                    <p className="text-xs text-foreground/80 mt-1">{report.description}</p>
                  </div>
                  <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted">
                    <span>Severity: {report.severity}</span>
                    <Badge tone="success" className="text-[10px]">
                      Community Verified
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "initiatives" && (
        <InitiativesList
          initiatives={summary.active_initiatives}
          onPledge={handlePledge}
          isModeratorOrAdmin={isModeratorOrAdmin}
        />
      )}

      {activeTab === "moderation" && isModeratorOrAdmin && (
        <ModerationQueueView pendingReports={pendingReports} onModerate={handleModerate} />
      )}

      {/* Report Form Dialog */}
      <ReportFormModal
        groupId={activeGroup.id}
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={handleCreateReport}
      />
    </div>
  );
}
