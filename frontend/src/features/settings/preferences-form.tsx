"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { useOptions } from "@/components/layout/options-context";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import { describeApiError } from "@/lib/api/messages";
import type { HouseholdOut } from "@/lib/api/types";
import { formToProfile, householdToForm } from "@/features/household/form-model";
import { t } from "@/lib/i18n";

/** Saves unit preferences by sending the household's existing profile with only these fields changed. */
export function UnitPreferencesForm({ household }: { household: HouseholdOut }) {
  const router = useRouter();
  const options = useOptions();
  const client = useApi();
  const { notify } = useToast();
  const [distance, setDistance] = React.useState<string>(
    household.unit_preferences.distance ?? "km",
  );
  const [temperature, setTemperature] = React.useState<string>(
    household.unit_preferences.temperature ?? "celsius",
  );
  const [saving, setSaving] = React.useState(false);
  const dirty =
    distance !== (household.unit_preferences.distance ?? "km") ||
    temperature !== (household.unit_preferences.temperature ?? "celsius");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const base = householdToForm(household);
      await api.updateHousehold(
        client,
        household.id,
        formToProfile(
          { ...base, distance_unit: distance, temperature_unit: temperature },
          options,
        ) as never,
      );
      notify(t("settings.app.saved"), "success");
      router.refresh();
    } catch (err) {
      notify(`${t("household.saveFailed")} ${describeApiError(err)}`, "danger");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="pref-distance" label={t("settings.app.distance")}>
          {(p) => (
            <Select {...p} value={distance} onChange={(e) => setDistance(e.target.value)}>
              {options.distance_units.map((u) => (
                <option key={u} value={u}>
                  {t(`settings.app.units.${u}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="pref-temperature" label={t("settings.app.temperature")}>
          {(p) => (
            <Select {...p} value={temperature} onChange={(e) => setTemperature(e.target.value)}>
              {options.temperature_units.map((u) => (
                <option key={u} value={u}>
                  {t(`settings.app.units.${u}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Button type="submit" loading={saving} disabled={!dirty}>
        {saving ? t("common.saving") : t("common.save")}
      </Button>
    </form>
  );
}
