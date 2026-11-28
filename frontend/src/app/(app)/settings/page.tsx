import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { AccountActions } from "@/features/settings/account-section";
import { UnitPreferencesForm } from "@/features/settings/preferences-form";
import { precisionText } from "@/features/location/precision";
import { loadPrimaryHousehold } from "@/lib/api/households";
import { getServerApi } from "@/lib/api/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { t, tList } from "@/lib/i18n";

export const metadata: Metadata = { title: t("settings.title") };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await getServerSupabase();
  const email = (await supabase?.auth.getUser())?.data.user?.email ?? null;
  let household = null;
  try {
    household = (await loadPrimaryHousehold(await getServerApi())).household;
  } catch {
    household = null;
  }
  const loc = household?.location;
  const decimals = 2;
  const section = (
    id: string,
    title: string,
    description: string | undefined,
    body: React.ReactNode,
  ) => (
    <Card className="overflow-hidden">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle as="h2">
          <span id={id}>{title}</span>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">{body}</CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: t("nav.overview"), href: "/overview" }, { label: t("nav.settings") }]}
      />
      <SectionHeading title={t("settings.title")} description={t("settings.subtitle")} />
      <div className="grid gap-6 lg:grid-cols-2">
        {section(
          "account",
          t("settings.account.title"),
          undefined,
          <AccountActions email={email} />,
        )}
        {section(
          "household",
          t("settings.household.title"),
          t("settings.household.body"),
          <Button asChild variant="secondary">
            <Link href="/household">{t("settings.household.link")}</Link>
          </Button>,
        )}
        {section(
          "location",
          t("settings.locationPrefs.title"),
          t("settings.locationPrefs.body"),
          <div className="space-y-3">
            <p className="text-sm text-muted">{t("settings.locationPrefs.current")}</p>
            <p className="font-medium">{loc ? loc.label : t("settings.locationPrefs.none")}</p>
            {loc ? (
              <p className="text-sm text-muted">
                {precisionText(
                  {
                    label: loc.label,
                    locality: loc.locality,
                    city: loc.city,
                    region: loc.region,
                    country_code: loc.country_code,
                    latitude: loc.latitude_rounded,
                    longitude: loc.longitude_rounded,
                    precision_level:
                      loc.precision_level === "coarse_coordinates"
                        ? "coarse_coordinates"
                        : "locality",
                  },
                  decimals,
                )}
              </p>
            ) : null}
            <Button asChild variant="secondary">
              <Link href="/household">{t("settings.locationPrefs.link")}</Link>
            </Button>
          </div>,
        )}
        {section(
          "privacy",
          t("settings.privacy.title"),
          t("settings.privacy.body"),
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {tList<string>("settings.privacy.items").map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>,
        )}
        {section(
          "language",
          t("settings.language.title"),
          undefined,
          <p className="text-sm">{t("settings.language.body")}</p>,
        )}
        {section(
          "app",
          t("settings.app.title"),
          undefined,
          household ? (
            <UnitPreferencesForm household={household} />
          ) : (
            <Alert tone="info">{t("settings.app.noHousehold")}</Alert>
          ),
        )}
      </div>
    </div>
  );
}
