"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CreateReportRequest, ReportCategory, ReportSeverity } from "@/lib/api/types";
import { AlertTriangle, ShieldCheck, X } from "lucide-react";

interface Props {
  groupId: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateReportRequest) => Promise<void>;
}

const CATEGORIES: { label: string; value: ReportCategory }[] = [
  { label: "Open Waste / Garbage Burning", value: "waste_burning" },
  { label: "Visible Smoke Plume", value: "smoke_plume" },
  { label: "Construction Dust / Uncovered Debris", value: "construction_dust" },
  { label: "Road Dust Resuspension", value: "road_dust" },
  { label: "Biomass / Chulha Emissions", value: "biomass_burning" },
  { label: "Industrial Emission Plume", value: "industrial_emission" },
  { label: "Other Pollution Source", value: "other" },
];

const SEVERITIES: { label: string; value: ReportSeverity }[] = [
  { label: "Low (Noticeable haze / odor)", value: "low" },
  { label: "Medium (Moderate particulate density)", value: "medium" },
  { label: "High (Heavy dense smoke plume)", value: "high" },
  { label: "Severe (Acutely hazardous / zero visibility)", value: "severe" },
];

export function ReportFormModal({ groupId, isOpen, onClose, onSubmit }: Props) {
  const [category, setCategory] = useState<ReportCategory>("waste_burning");
  const [coarseLocality, setCoarseLocality] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<ReportSeverity>("medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coarseLocality.trim().length < 3) {
      setError("Please provide a general neighbourhood or landmark description.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Please describe the pollution observation in at least 10 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        group_id: groupId,
        category,
        coarse_locality: coarseLocality.trim(),
        description: description.trim(),
        severity,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit pollution report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <Card className="w-full max-w-lg p-6 space-y-5 bg-surface border-border shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning" />
            <h3 className="text-base font-semibold text-foreground">Report Pollution Source</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-surface-raised transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && <Alert tone="danger">{error}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Source Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="w-full text-xs rounded-lg border border-border bg-surface-raised p-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Coarse Locality or Landmark
            </label>
            <Input
              value={coarseLocality}
              onChange={(e) => setCoarseLocality(e.target.value)}
              placeholder="e.g. Near Anand Vihar ISBT Flyover / Sector 62 Metro"
              required
            />
            <div className="flex items-start gap-1.5 mt-1.5 text-[11px] text-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Privacy Protected:</strong> Do not include house numbers, flat numbers, or
                personal resident names. Reports with private addresses will be rejected.
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Severity Observation
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as ReportSeverity)}
              className="w-full text-xs rounded-lg border border-border bg-surface-raised p-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {SEVERITIES.map((sev) => (
                <option key={sev.value} value={sev.value}>
                  {sev.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Observation Details
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Describe the visible smoke, active burning, dust conditions, or odor."
              className="w-full text-xs rounded-lg border border-border bg-surface-raised p-2.5 text-foreground placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-primary"
              required
            />
          </div>

          <div className="p-3 rounded-lg bg-surface-raised border border-border text-[11px] text-muted">
            Reports default to <strong>Pending Community Review</strong> to maintain high data
            quality and prevent abuse before public aggregation.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
