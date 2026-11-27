"use client";

import { ErrorState } from "@/components/ui/error-state";
import { t } from "@/lib/i18n";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <ErrorState message={t("errors.boundaryBody")} reference={error.digest} onRetry={reset} />
    </div>
  );
}
