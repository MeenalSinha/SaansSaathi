import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Wordmark with a simple contour-line mark: three stacked arcs suggesting moving air. */
export function BrandMark({
  className,
  inverted,
  hideTextOnMobile = false,
}: {
  className?: string;
  inverted?: boolean;
  hideTextOnMobile?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        viewBox="0 0 32 32"
        className="size-8 shrink-0"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M4 11c4-5 8-5 12 0s8 5 12 0" />
        <path d="M4 17.5c4-5 8-5 12 0s8 5 12 0" opacity="0.75" />
        <path d="M4 24c4-5 8-5 12 0s8 5 12 0" opacity="0.5" />
      </svg>
      <span
        className={cn(
          "font-serif text-xl font-semibold tracking-tight",
          hideTextOnMobile ? "hidden sm:inline" : "",
          inverted ? "text-primary-foreground" : "text-primary",
        )}
      >
        {t("brand.name")}
      </span>
    </span>
  );
}
