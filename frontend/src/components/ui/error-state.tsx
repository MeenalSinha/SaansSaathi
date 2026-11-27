import { OctagonAlert } from "lucide-react";
import * as React from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function ErrorState({
  title = t("errors.boundaryTitle"),
  message,
  reference,
  onRetry,
  className,
  children,
}: {
  title?: string;
  message: string;
  reference?: string;
  onRetry?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-lg border border-danger/40 bg-danger-soft p-6",
        className,
      )}
    >
      <OctagonAlert className="size-6 text-danger" aria-hidden="true" />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="max-w-prose text-sm">{message}</p>
        {reference ? (
          <p className="text-xs text-muted">{t("errors.reference", { id: reference })}</p>
        ) : null}
      </div>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      ) : null}
      {children}
    </div>
  );
}
