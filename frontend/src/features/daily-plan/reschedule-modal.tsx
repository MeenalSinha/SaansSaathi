"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ActivityItemDomain } from "@/lib/api/types";

interface RescheduleModalProps {
  activity: ActivityItemDomain | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (activityId: string, newStart: string, newEnd: string) => Promise<void>;
}

export function RescheduleModal({ activity, open, onOpenChange, onConfirm }: RescheduleModalProps) {
  const [startTime, setStartTime] = React.useState("");
  const [endTime, setEndTime] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (activity) {
      const s = new Date(activity.suggested_start);
      const e = new Date(activity.suggested_end);
      setStartTime(s.toTimeString().slice(0, 5));
      setEndTime(e.toTimeString().slice(0, 5));
      setError(null);
    }
  }, [activity]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activity) return;
    if (!startTime || !endTime) {
      setError("Please specify both start and end times.");
      return;
    }
    if (endTime < startTime) {
      setError("End time cannot be earlier than start time.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const baseDate = activity.suggested_start.slice(0, 10);
      const newStartIso = `${baseDate}T${startTime}:00`;
      const newEndIso = `${baseDate}T${endTime}:00`;

      await onConfirm(activity.id, newStartIso, newEndIso);
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to reschedule activity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`Reschedule: ${activity?.title ?? "Activity"}`}
        description="Choose a custom time window that better suits your household's daily commitments."
      >
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-md bg-rose-50 p-3 text-xs text-rose-700" role="alert">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="start-time"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                Start Time
              </label>
              <input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label
                htmlFor="end-time"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                End Time
              </label>
              <input
                id="end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <p className="text-[11px] text-muted">
            Tip: Shifting outdoor cardio exercises toward 12:00–15:00 reduces particulate exposure
            compared to early morning hours.
          </p>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Confirm Reschedule"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
