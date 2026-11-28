import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/toast";
import { Alert } from "@/components/ui/alert";
import { getPublicConfig } from "@/config/env";
import { I18nProvider } from "@/components/layout/i18n-provider";
import { t } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${t("brand.name")}: ${t("brand.tagline")}`,
    template: `%s | ${t("brand.name")}`,
  },
  description: t("landing.hero.body"),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f4d3a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cfg = getPublicConfig();
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <I18nProvider>
          <ToastProvider>
            {!cfg.ok ? (
              <div className="mx-auto max-w-content px-4 pt-4">
                <Alert tone="danger" title={t("errors.configTitle")}>
                  {t("errors.configBody", { names: cfg.missing.join(", ") })}
                </Alert>
              </div>
            ) : null}
            {children}
          </ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
