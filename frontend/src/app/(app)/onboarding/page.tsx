import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@/lib/api/endpoints";
import { getServerApi } from "@/lib/api/server";
import { OnboardingWizard } from "@/features/household/onboarding-wizard";
import { ErrorState } from "@/components/ui/error-state";
import { describeApiError } from "@/lib/api/messages";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.title") };

export default async function OnboardingPage() {
  try {
    const existing = await api.listHouseholds(await getServerApi());
    if (existing.length > 0) redirect("/overview");
  } catch (error) {
    if (isRedirect(error)) throw error;
    return <ErrorState title={t("errors.unavailable")} message={describeApiError(error)} />;
  }
  return <OnboardingWizard />;
}

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}
