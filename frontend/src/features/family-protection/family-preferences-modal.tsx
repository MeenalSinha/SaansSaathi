"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { FamilyPreferencesUpdate, FamilyProtectionSummary } from "@/lib/api/types";
import { ShieldCheck, X } from "lucide-react";

interface Props {
  summary: FamilyProtectionSummary;
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: FamilyPreferencesUpdate) => Promise<void>;
}

export function FamilyPreferencesModal({ summary, isOpen, onClose, onSave }: Props) {
  const [adults, setAdults] = useState<number>(summary.active_member_groups["adults"] || 1);
  const [children, setChildren] = useState<number>(summary.active_member_groups["children"] || 0);
  const [olderAdults, setOlderAdults] = useState<number>(
    summary.active_member_groups["older_adults"] || 0,
  );
  const [conservative, setConservative] = useState<boolean>(summary.conservative_guidance_active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await onSave({
        member_groups: {
          adults: Math.max(1, adults),
          children: Math.max(0, children),
          older_adults: Math.max(0, olderAdults),
        },
        conservative_guidance: conservative,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update family preferences");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="family-pref-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <Card className="max-w-md w-full p-6 space-y-5 bg-surface border-border shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted hover:text-foreground transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <h3
            id="family-pref-title"
            className="text-lg font-semibold text-foreground flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5 text-primary" />
            Family Group Preferences
          </h3>
          <p className="text-xs text-muted mt-1">
            Configure coarse household member counts to adapt air quality precautions. No individual
            names, ages, or medical records are collected.
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs bg-error/10 text-error rounded-lg border border-error/20">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Adults (Age 18–64)
              </label>
              <Input
                type="number"
                min="1"
                max="50"
                value={adults}
                onChange={(e) => setAdults(parseInt(e.target.value) || 1)}
                required
                aria-label="Number of adults"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Children & Infants (Under 18)
              </label>
              <Input
                type="number"
                min="0"
                max="50"
                value={children}
                onChange={(e) => setChildren(parseInt(e.target.value) || 0)}
                aria-label="Number of children"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Older Adults (Age 65+)
              </label>
              <Input
                type="number"
                min="0"
                max="50"
                value={olderAdults}
                onChange={(e) => setOlderAdults(parseInt(e.target.value) || 0)}
                aria-label="Number of older adults"
              />
            </div>
          </div>

          {/* Conservative Precaution Mode Toggle */}
          <div className="p-3.5 rounded-xl bg-surface-raised border border-border space-y-1.5">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={conservative}
                onChange={(e) => setConservative(e.target.checked)}
                className="mt-1 rounded border-border text-primary focus:ring-primary h-4 w-4"
              />
              <div>
                <span className="text-xs font-semibold text-foreground">
                  Conservative Precaution Mode
                </span>
                <p className="text-[11px] text-muted mt-0.5">
                  Lowers advisory trigger thresholds by 25% to offer more cautious general
                  precautions. Useful for households with respiratory sensitivities without
                  disclosing medical conditions.
                </p>
              </div>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Preferences"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
