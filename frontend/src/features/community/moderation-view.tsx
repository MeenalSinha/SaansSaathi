"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CommunityReportDomain, ModerateReportRequest } from "@/lib/api/types";
import { Check, Flag, Shield, X } from "lucide-react";

interface Props {
  pendingReports: CommunityReportDomain[];
  onModerate: (reportId: string, payload: ModerateReportRequest) => Promise<void>;
}

export function ModerationQueueView({ pendingReports, onModerate }: Props) {
  const [reason] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleAction = async (reportId: string, act: "approve" | "reject" | "flag") => {
    try {
      setProcessing(true);
      await onModerate(reportId, { action: act, reason: reason || undefined });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-warning" />
          <h3 className="text-base font-semibold text-foreground">Community Moderation Queue</h3>
          <Badge tone="warning" className="text-xs">
            {pendingReports.length} Pending
          </Badge>
        </div>
        <p className="text-xs text-muted">
          Review community reports before making them visible on the public dashboard.
        </p>
      </div>

      {pendingReports.length === 0 ? (
        <Card className="p-8 text-center border-dashed bg-surface-raised">
          <p className="text-xs text-muted">
            All submitted community reports have been moderated. The queue is empty!
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {pendingReports.map((report) => (
            <Card key={report.id} className="p-4 space-y-3 bg-surface border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone="warning" className="text-xs uppercase">
                    {report.category.replace("_", " ")}
                  </Badge>
                  <Badge tone="neutral" className="text-xs">
                    Severity: {report.severity}
                  </Badge>
                </div>
                <span className="text-xs text-muted">
                  {new Date(report.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-foreground">
                  Location: {report.coarse_locality}
                </p>
                <p className="text-xs text-foreground/80 mt-1">{report.description}</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleAction(report.id, "reject")}
                  disabled={processing}
                  className="text-danger hover:text-danger hover:bg-danger-soft"
                >
                  <X className="w-3.5 h-3.5 mr-1" />
                  Reject
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleAction(report.id, "flag")}
                  disabled={processing}
                  className="text-warning hover:text-warning hover:bg-warning-soft"
                >
                  <Flag className="w-3.5 h-3.5 mr-1" />
                  Flag
                </Button>

                <Button
                  size="sm"
                  onClick={() => handleAction(report.id, "approve")}
                  disabled={processing}
                >
                  <Check className="w-3.5 h-3.5 mr-1" />
                  Approve Report
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
