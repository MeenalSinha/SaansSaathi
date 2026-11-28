"use client";

import { useCallback, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type { NotificationEventDomain, NotificationSeverity } from "@/lib/api/types";
import { Bell, CheckCheck, ShieldAlert } from "lucide-react";

interface NotificationInboxProps {
  householdId: string;
  initialEvents?: NotificationEventDomain[];
}

const SEVERITY_TONES: Record<NotificationSeverity, "info" | "warning" | "danger"> = {
  info: "info",
  warning: "warning",
  critical: "danger",
};

export function NotificationInbox({ householdId, initialEvents = [] }: NotificationInboxProps) {
  const [events, setEvents] = useState<NotificationEventDomain[]>(initialEvents);
  const [loading, setLoading] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const client = getBrowserApi();

  const fetchInbox = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.listNotificationInbox(client, householdId, unreadOnly, 50);
      setEvents(res);
    } catch {
      // Keep existing events on transient fetch error
    } finally {
      setLoading(false);
    }
  }, [client, householdId, unreadOnly]);

  const handleMarkRead = async (eventId: string) => {
    try {
      setActionInProgress(eventId);
      await api.markNotificationRead(client, eventId);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, read: true } : e)));
    } catch {
      // Graceful error handling
    } finally {
      setActionInProgress(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setActionInProgress("all");
      await api.markAllNotificationsRead(client, householdId);
      setEvents((prev) => prev.map((e) => ({ ...e, read: true })));
    } catch {
      // Graceful error handling
    } finally {
      setActionInProgress(null);
    }
  };

  const filteredEvents = events.filter((ev) => {
    if (selectedSeverity !== "all" && ev.severity !== selectedSeverity) {
      return false;
    }
    if (unreadOnly && ev.read) {
      return false;
    }
    return true;
  });

  const unreadCount = events.filter((e) => !e.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Notification Center
          </h2>
          <p className="text-sm text-muted">
            {unreadCount > 0
              ? `${unreadCount} unread alert${unreadCount > 1 ? "s" : ""}`
              : "All caught up — no unread alerts"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={actionInProgress !== null}
            >
              <CheckCheck className="size-4" aria-hidden="true" />
              Mark all as read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={fetchInbox} disabled={loading}>
            {loading ? <Spinner className="size-4" /> : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <span className="text-xs font-medium text-muted">Filter:</span>
        {(["all", "critical", "warning", "info"] as const).map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSelectedSeverity(sev)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedSeverity === sev
                ? "bg-primary text-primary-foreground"
                : "bg-surface-subtle text-muted hover:bg-surface hover:text-foreground"
            }`}
          >
            {sev.charAt(0).toUpperCase() + sev.slice(1)}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="rounded border-border text-primary focus:ring-primary size-3.5"
          />
          Unread only
        </label>
      </div>

      {loading && events.length === 0 ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-8" />
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications">
          <p className="text-sm text-muted">
            {unreadOnly
              ? "You have no unread notifications matching your filters."
              : "No notifications have been generated for your household yet."}
          </p>
        </EmptyState>
      ) : (
        <div className="space-y-3" role="feed" aria-label="Household alerts feed">
          {filteredEvents.map((ev) => (
            <Card
              key={ev.id}
              className={`p-4 transition-all ${
                ev.read ? "bg-surface/50 border-border" : "bg-surface border-primary/40 shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={SEVERITY_TONES[ev.severity]}>{ev.severity.toUpperCase()}</Badge>
                    <span className="text-xs font-mono text-muted uppercase">
                      {ev.event_type.replace(/_/g, " ")}
                    </span>
                    {!ev.read && (
                      <span
                        className="inline-flex size-2 rounded-full bg-primary"
                        aria-label="Unread"
                      />
                    )}
                    <span className="text-xs text-muted ml-auto">
                      {new Date(ev.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>

                  <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                    {ev.severity === "critical" && (
                      <ShieldAlert className="size-4 text-danger inline" aria-hidden="true" />
                    )}
                    {ev.title}
                  </h3>

                  <p className="text-sm text-foreground/80 leading-relaxed">{ev.body}</p>
                </div>

                {!ev.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkRead(ev.id)}
                    disabled={actionInProgress === ev.id}
                    className="text-xs"
                    aria-label="Mark as read"
                  >
                    {actionInProgress === ev.id ? <Spinner className="size-3.5" /> : "Mark read"}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
