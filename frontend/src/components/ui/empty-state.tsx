import type { LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-md border border-dashed border-border-strong bg-surface-muted/50 p-5",
        className,
      )}
    >
      <Icon className="size-6 text-muted" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        {children ? <div className="max-w-prose text-sm text-muted">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}
