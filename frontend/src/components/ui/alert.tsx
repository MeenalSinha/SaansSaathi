import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva("flex gap-3 rounded-md border p-4 text-sm", {
  variants: {
    tone: {
      info: "border-info/30 bg-info-soft text-foreground [&_svg]:text-info",
      success: "border-success/30 bg-success-soft text-foreground [&_svg]:text-success",
      warning: "border-warning/40 bg-warning-soft text-foreground [&_svg]:text-warning",
      danger: "border-danger/40 bg-danger-soft text-foreground [&_svg]:text-danger",
    },
  },
  defaultVariants: { tone: "info" },
});

const icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: OctagonAlert };

interface AlertProps extends VariantProps<typeof alertVariants> {
  title?: string;
  children?: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}

/** Status is conveyed by icon, title and text, never by colour alone. */
export function Alert({ tone = "info", title, children, className, actions }: AlertProps) {
  const Icon = icons[tone ?? "info"];
  return (
    <div
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
      className={cn(alertVariants({ tone }), className)}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-foreground/90">{children}</div> : null}
        {actions ? <div className="pt-2">{actions}</div> : null}
      </div>
    </div>
  );
}
