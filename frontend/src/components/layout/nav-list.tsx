"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "@/config/navigation";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label={t("common.primaryNavigation")} className="space-y-4 px-3 py-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <h2 className="px-3 pt-2 pb-1 font-sans text-[10px] font-bold uppercase tracking-widest text-muted/80">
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
                      className="flex min-h-[2.35rem] items-center gap-2.5 rounded-md px-3 text-sm text-muted/70 cursor-not-allowed"
                    >
                      <Icon className="size-4 shrink-0 opacity-50" aria-hidden="true" />
                      <span className="flex-1" aria-hidden="true">
                        {label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="rounded border border-border px-1.5 py-0.2 text-[0.65rem] font-semibold text-muted"
                      >
                        {t("common.planned")}
                      </span>
                    </span>
                  </li>
                );
              }
              const isSettingsAnchor = item.href.includes("#");
              const current = isSettingsAnchor
                ? pathname === "/settings" &&
                  typeof window !== "undefined" &&
                  window.location.hash === "#privacy"
                : pathname === item.href ||
                  (item.href !== "/overview" && pathname.startsWith(`${item.href}/`));

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "group flex min-h-[2.35rem] items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-all duration-fast",
                      current
                        ? "bg-primary/10 text-primary font-semibold shadow-xs"
                        : "text-foreground/80 hover:bg-surface-muted/80 hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        current ? "text-primary" : "text-muted group-hover:text-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate">{label}</span>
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
