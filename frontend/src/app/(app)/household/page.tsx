import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { HouseholdEditor } from "@/features/household/household-editor";
import { describeApiError } from "@/lib/api/messages";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { getServerApi } from "@/lib/api/server";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("household.title") };
export const dynamic = "force-dynamic";

export default async function HouseholdPage() {
  let household;
  try {
    ({ household } = await loadPrimaryHousehold(await getServerApi()));
  } catch (error) {
    return <ErrorState title={t("errors.unavailable")} message={describeApiError(error)} />;
  }
  if (!household) redirect("/onboarding");
  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: t("nav.overview"), href: "/overview" }, { label: t("nav.household") }]}
      />
      <SectionHeading title={t("household.title")} description={t("household.subtitle")} />
      <HouseholdEditor key={household.updated_at} household={household} />
    </div>
  );
}
