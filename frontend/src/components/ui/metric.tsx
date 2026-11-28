import * as React from "react";

export function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-border/80 bg-surface-muted/40 p-4 transition-colors">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 font-serif text-2xl font-bold tracking-tight text-foreground">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-muted/80">{hint}</p> : null}
    </div>
  );
}
