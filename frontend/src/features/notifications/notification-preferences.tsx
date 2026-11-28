"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBrowserApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type {
  MinSeverityLevel,
  NotificationPreferencesDomain,
  UpdateNotificationPreferencesRequest,
} from "@/lib/api/types";
import { BellRing, Check, Clock, Moon, ShieldAlert } from "lucide-react";

interface NotificationPreferencesProps {
  householdId: string;
  initialPreferences: NotificationPreferencesDomain;
}

export function NotificationPreferences({
  householdId,
  initialPreferences,
}: NotificationPreferencesProps) {
  const [prefs, setPrefs] = useState<NotificationPreferencesDomain>(initialPreferences);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const client = getBrowserApi();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setErrorMessage(null);
      setSavedSuccess(false);

      const payload: UpdateNotificationPreferencesRequest = {
        quiet_hours_start: prefs.quiet_hours_start,
        quiet_hours_end: prefs.quiet_hours_end,
        allow_severe_overrides: prefs.allow_severe_overrides,
        morning_briefing_time: prefs.morning_briefing_time,
        evening_briefing_time: prefs.evening_briefing_time,
        min_severity_level: prefs.min_severity_level,
        email_enabled: prefs.email_enabled,
        in_app_enabled: prefs.in_app_enabled,
      };

      const updated = await api.updateNotificationPreferences(client, householdId, payload);
      setPrefs(updated);
      setSavedSuccess(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save preferences.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {savedSuccess && (
        <Alert tone="success">
          <Check className="size-4 text-success inline mr-2" aria-hidden="true" />
          Notification preferences updated successfully.
        </Alert>
      )}

      {errorMessage && <Alert tone="danger">{errorMessage}</Alert>}

      {/* Quiet Hours Section */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-border">
          <Moon className="size-5 text-primary" aria-hidden="true" />
          <h3 className="font-semibold text-foreground text-base">Quiet Hours & Anti-Fatigue</h3>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-muted">
            Suppresses routine alerts overnight to protect your household sleep schedule.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Quiet Hours Start</label>
              <input
                type="time"
                value={prefs.quiet_hours_start.slice(0, 5)}
                onChange={(e) => setPrefs({ ...prefs, quiet_hours_start: `${e.target.value}:00` })}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Quiet Hours End</label>
              <input
                type="time"
                value={prefs.quiet_hours_end.slice(0, 5)}
                onChange={(e) => setPrefs({ ...prefs, quiet_hours_end: `${e.target.value}:00` })}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border/60">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.allow_severe_overrides}
                onChange={(e) => setPrefs({ ...prefs, allow_severe_overrides: e.target.checked })}
                className="mt-1 rounded border-border text-primary focus:ring-primary size-4"
              />
              <div>
                <span className="font-medium text-foreground text-sm flex items-center gap-1.5">
                  <ShieldAlert className="size-4 text-danger" aria-hidden="true" />
                  Hazardous Exposure & GRAP IV Override
                </span>
                <p className="text-xs text-muted">
                  Allow critical air quality warnings (AQI &gt; 400 or emergency public health
                  directives) to bypass quiet hours.
                </p>
              </div>
            </label>
          </div>
        </div>
      </Card>

      {/* Routine Briefings Section */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-border">
          <Clock className="size-5 text-primary" aria-hidden="true" />
          <h3 className="font-semibold text-foreground text-base">
            Scheduled Environmental Briefings
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Morning Intelligence Briefing
            </label>
            <input
              type="time"
              value={prefs.morning_briefing_time.slice(0, 5)}
              onChange={(e) =>
                setPrefs({ ...prefs, morning_briefing_time: `${e.target.value}:00` })
              }
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <p className="text-[11px] text-muted mt-1">
              Daily NAQI projections and inversion peak window before morning routines.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Evening Smog &amp; Tomorrow&apos;s Outlook
            </label>
            <input
              type="time"
              value={prefs.evening_briefing_time.slice(0, 5)}
              onChange={(e) =>
                setPrefs({ ...prefs, evening_briefing_time: `${e.target.value}:00` })
              }
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <p className="text-[11px] text-muted mt-1">
              Overnight inversion forecast and safe ventilation windows.
            </p>
          </div>
        </div>
      </Card>

      {/* Threshold & Delivery Channels */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-border">
          <BellRing className="size-5 text-primary" aria-hidden="true" />
          <h3 className="font-semibold text-foreground text-base">
            Alert Sensitivity &amp; Channels
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Minimum Alert Severity Threshold
            </label>
            <select
              value={prefs.min_severity_level}
              onChange={(e) =>
                setPrefs({ ...prefs, min_severity_level: e.target.value as MinSeverityLevel })
              }
              className="w-full sm:w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="moderate">Moderate (NAQI &gt; 100)</option>
              <option value="poor">Poor (NAQI &gt; 200)</option>
              <option value="very_poor">Very Poor (NAQI &gt; 300)</option>
              <option value="severe">Severe Only (NAQI &gt; 400)</option>
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-border/60">
            <span className="block text-sm font-medium text-foreground">Delivery Channels</span>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.in_app_enabled}
                  onChange={(e) => setPrefs({ ...prefs, in_app_enabled: e.target.checked })}
                  className="rounded border-border text-primary size-4"
                />
                In-App Feed &amp; Inbox
              </label>
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.email_enabled}
                  onChange={(e) => setPrefs({ ...prefs, email_enabled: e.target.checked })}
                  className="rounded border-border text-primary focus:ring-primary size-4"
                />
                Email Digest
              </label>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save Notification Preferences
        </Button>
      </div>
    </form>
  );
}
