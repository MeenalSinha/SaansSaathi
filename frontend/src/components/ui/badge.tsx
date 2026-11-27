import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold",
  {
    variants: {
      tone: {
        neutral: "border-border-strong bg-surface-muted text-foreground",
        success: "border-success/40 bg-success-soft text-success",
        warning: "border-warning/40 bg-warning-soft text-warning",
        danger: "border-danger/40 bg-danger-soft text-danger",
        info: "border-info/40 bg-info-soft text-info",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  tone,
  className,
  children,
  icon: Icon,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants> & {
    icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {Icon ? <Icon className="size-3.5" aria-hidden={true} /> : null}
      {children}
    </span>
  );
}
