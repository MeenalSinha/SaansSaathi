import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { SectionHeading } from "@/components/ui/section-heading";
import { BackendStatus } from "@/features/status/backend-status";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("status.title") };

export default function StatusPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/" aria-label={t("brand.name")}>
        <BrandMark />
      </Link>
      <main id="main" className="mt-10 space-y-6">
        <SectionHeading title={t("status.title")} description={t("status.subtitle")} />
        <BackendStatus />
      </main>
    </div>
  );
}
