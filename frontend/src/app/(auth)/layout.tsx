import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { t } from "@/lib/i18n";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
        <Link href="/" aria-label={t("brand.name")}>
          <BrandMark inverted />
        </Link>
        <div className="max-w-md space-y-4">
          <p className="font-serif text-3xl font-semibold leading-tight">{t("auth.panel.title")}</p>
          <p className="text-primary-foreground/85">{t("auth.panel.body")}</p>
        </div>
        <p className="text-sm text-primary-foreground/80">{t("brand.tagline")}</p>
      </aside>
      <div className="flex flex-col">
        <header className="flex h-header items-center px-4 sm:px-8 lg:hidden">
          <Link href="/" aria-label={t("brand.name")}>
            <BrandMark />
          </Link>
        </header>
        <main id="main" className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
