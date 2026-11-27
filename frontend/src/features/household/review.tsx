import { useOptions } from "@/components/layout/options-context";
import { Table, TBody, TD, TH, TR } from "@/components/ui/table";
import { t } from "@/lib/i18n";
import { precisionText } from "@/features/location/location-picker";
import { ACTIVITY_KEYS, type HouseholdFormValues } from "./form-model";

export function ReviewTable({ values }: { values: HouseholdFormValues }) {
  const o = useOptions();
  const activities = [
    ...ACTIVITY_KEYS.filter((k) => values[k]).map((k) => t(`onboarding.activities.${k}`)),
    ...values.other_activities.map((k) => t(`onboarding.activities.other.${k}`)),
  ];
  const none = t("onboarding.review.none");
  const rows: [string, string][] = [
    [t("onboarding.review.rows.name"), values.display_name.trim() || t("common.notProvided")],
    [
      t("onboarding.review.rows.members"),
      t("onboarding.review.membersValue", {
        adults: values.adults,
        children: values.children,
        older: values.older_adults,
      }),
    ],
    [t("onboarding.review.rows.activities"), activities.length ? activities.join(", ") : none],
    [
      t("onboarding.review.rows.commute"),
      values.share_commute && values.commute_mode
        ? t("onboarding.review.commuteValue", {
            mode: t(`onboarding.commute.modeOptions.${values.commute_mode}`),
            distance: values.commute_distance,
            trips: values.commute_trips,
          })
        : t("common.notProvided"),
    ],
    [
      t("onboarding.review.rows.budget"),
      values.share_budget ? `${o.currency} ${values.budget}` : t("common.notProvided"),
    ],
    [
      t("onboarding.review.rows.location"),
      values.location
        ? `${values.location.label}, ${values.location.city}. ${precisionText(values.location, o.coordinate_decimals)}`
        : t("common.notProvided"),
    ],
    [
      t("onboarding.review.rows.language"),
      t(`household.languageOptions.${values.preferred_language}`),
    ],
  ];
  return (
    <Table caption={t("onboarding.review.title")}>
      <TBody>
        {rows.map(([k, v]) => (
          <TR key={k}>
            <TH>{k}</TH>
            <TD>{v}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
