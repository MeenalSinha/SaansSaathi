"use client";

import { Minus, Plus } from "lucide-react";
import { t } from "@/lib/i18n";

interface Props {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** Spin-button style counter built from real buttons so it works with touch, keyboard and screen readers. */
export function NumberStepper({ id, label, hint, value, min, max, onChange }: Props) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <label htmlFor={id} className="block text-base font-medium">
          {label}
        </label>
        {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={t("common.decrease", { label })}
          disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}
          className="flex size-11 items-center justify-center rounded-md border border-border-strong bg-surface hover:bg-surface-muted disabled:opacity-50"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          role="spinbutton"
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          value={value}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value.replace(/\D/g, ""), 10);
            onChange(Number.isNaN(n) ? min : clamp(n));
          }}
          className="h-11 w-14 rounded-md border border-border-strong bg-surface text-center text-base"
        />
        <button
          type="button"
          aria-label={t("common.increase", { label })}
          disabled={value >= max}
          onClick={() => onChange(clamp(value + 1))}
          className="flex size-11 items-center justify-center rounded-md border border-border-strong bg-surface hover:bg-surface-muted disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
