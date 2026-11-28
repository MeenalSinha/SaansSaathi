"use client";

import { useState } from "react";
import type {
  NotificationEventDomain,
  NotificationPreferencesDomain,
  WeeklyReportDomain,
} from "@/lib/api/types";
import { Bell, Calendar, Settings } from "lucide-react";
import { NotificationInbox } from "./notification-inbox";
import { NotificationPreferences } from "./notification-preferences";
import { WeeklyReportView } from "./weekly-report-view";

interface NotificationsViewProps {
  householdId: string;
  initialEvents: NotificationEventDomain[];
  initialPreferences: NotificationPreferencesDomain;
  initialWeeklyReport: WeeklyReportDomain | null;
}

type TabType = "inbox" | "preferences" | "weekly";

export function NotificationsView({
  householdId,
  initialEvents,
  initialPreferences,
  initialWeeklyReport,
}: NotificationsViewProps) {
  const [activeTab, setActiveTab] = useState<TabType>("inbox");

  const unreadCount = initialEvents.filter((e) => !e.read).length;

  return (
    <div className="space-y-6">
      <div className="flex border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab("inbox")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "inbox"
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:border-border hover:text-foreground"
          }`}
        >
          <Bell className="size-4" aria-hidden="true" />
          Alert Inbox
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-semibold text-primary">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("preferences")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "preferences"
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:border-border hover:text-foreground"
          }`}
        >
          <Settings className="size-4" aria-hidden="true" />
          Alert Preferences
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("weekly")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "weekly"
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:border-border hover:text-foreground"
          }`}
        >
          <Calendar className="size-4" aria-hidden="true" />
          Weekly Digest
        </button>
      </div>

      <div>
        {activeTab === "inbox" && (
          <NotificationInbox householdId={householdId} initialEvents={initialEvents} />
        )}
        {activeTab === "preferences" && (
          <NotificationPreferences
            householdId={householdId}
            initialPreferences={initialPreferences}
          />
        )}
        {activeTab === "weekly" && (
          <WeeklyReportView householdId={householdId} initialReport={initialWeeklyReport} />
        )}
      </div>
    </div>
  );
}
