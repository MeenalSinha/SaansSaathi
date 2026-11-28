"use client";

import { Globe } from "lucide-react";
import * as React from "react";
import { useI18n } from "./i18n-provider";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("common.selectLanguage")}
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle p-0.5 text-xs font-medium ${className}`}
    >
      <div className="flex items-center pl-2 pr-1 text-muted" aria-hidden="true">
        <Globe className="size-3.5" />
      </div>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
          locale === "en"
            ? "bg-brand text-white shadow-sm font-semibold"
            : "text-muted hover:text-foreground hover:bg-surface"
        }`}
      >
        <span className="hidden sm:inline">{t("common.english")}</span>
        <span className="sm:hidden">EN</span>
      </button>
      <button
        type="button"
        onClick={() => setLocale("hi")}
        aria-pressed={locale === "hi"}
        className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
          locale === "hi"
            ? "bg-brand text-white shadow-sm font-semibold"
            : "text-muted hover:text-foreground hover:bg-surface"
        }`}
      >
        <span className="hidden sm:inline">{t("common.hindi")}</span>
        <span className="sm:hidden">HI</span>
      </button>
    </div>
  );
}
