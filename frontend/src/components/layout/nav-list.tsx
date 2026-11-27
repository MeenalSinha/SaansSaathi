"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "@/config/navigation";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label={t("common.primaryNavigation")} className="space-y-6 px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.id}>
          <h2 className="px-3 pb-2 font-sans text-xs font-semibold uppercase tracking-wide text-muted">
            {t(group.labelKey)}
          </h2>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const label = t(item.labelKey);
              if (item.status === "planned") {
                return (
                  <li key={item.id}>
                    <span
                      aria-disabled="true"
                      aria-label={t("nav.plannedLabel", { name: label })}
                      className="flex min-h-touch items-center gap-3 rounded-md px-3 text-sm text-muted"
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      <span className="flex-1" aria-hidden="true">
                        {label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="rounded-sm border border-border-strong px-1.5 py-0.5 text-[0.7rem] font-semibold"
                      >
                        {t("common.planned")}
                      </span>
                    </span>
                  </li>
                );
              }
              const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex min-h-touch items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-fast",
                      current
                        ? "bg-primary-soft text-primary"
                        : "text-foreground hover:bg-surface-muted",
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
