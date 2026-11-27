"use client";

import * as React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useOptions } from "@/components/layout/options-context";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { RadioGroup, RadioOption } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/switch";
import { t } from "@/lib/i18n";
import { LocationPicker } from "@/features/location/location-picker";
import { ACTIVITY_KEYS, type HouseholdFormValues } from "./form-model";

type Form = UseFormReturn<HouseholdFormValues>;

export function BasicsSection({ form }: { form: Form }) {
  const err = form.formState.errors.display_name?.message;
  return (
    <Field
      id="display_name"
      label={t("onboarding.basics.name")}
      hint={t("onboarding.basics.nameHint")}
      error={err}
    >
      {(p) => (
        <Input
          {...p}
          placeholder={t("onboarding.basics.namePlaceholder")}
          maxLength={80}
          autoComplete="off"
          {...form.register("display_name")}
        />
      )}
    </Field>
  );
}

export function MembersSection({ form }: { form: Form }) {
  const o = useOptions();
  const [adults, children, older] = form.watch(["adults", "children", "older_adults"]);
  const set = (name: "adults" | "children" | "older_adults") => (v: number) =>
    form.setValue(name, v, { shouldDirty: true, shouldValidate: true });
  const err = form.formState.errors.adults?.message;
  return (
    <div className="divide-y divide-border">
      <NumberStepper
        id="adults"
        label={t("onboarding.members.adults")}
        hint={t("onboarding.members.adultsHint")}
        value={adults}
        min={1}
        max={o.max_household_size}
        onChange={set("adults")}
      />
      <NumberStepper
        id="children"
        label={t("onboarding.members.children")}
        hint={t("onboarding.members.childrenHint")}
        value={children}
        min={0}
        max={o.max_household_size}
        onChange={set("children")}
      />
      <NumberStepper
        id="older_adults"
        label={t("onboarding.members.older")}
        hint={t("onboarding.members.olderHint")}
        value={older}
        min={0}
        max={o.max_household_size}
        onChange={set("older_adults")}
      />
      <p className="pt-3 text-sm font-medium" aria-live="polite">
        {t("onboarding.members.total", { total: adults + children + older })}
      </p>
      {err ? (
        <p role="alert" className="pt-2 text-sm font-medium text-danger">
          {err}
        </p>
      ) : null}
    </div>
  );
}

export function ActivitiesSection({ form }: { form: Form }) {
  const o = useOptions();
  const others = form.watch("other_activities");
  return (
    <div className="space-y-4">
      <div>
        {ACTIVITY_KEYS.map((key) => (
          <Controller
            key={key}
            control={form.control}
            name={key}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onCheckedChange={(c) => field.onChange(c === true)}
                label={t(`onboarding.activities.${key}`)}
              />
            )}
          />
        ))}
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">
          {t("onboarding.activities.otherTitle")}
        </legend>
        {o.other_activities.map((key) => (
          <Checkbox
            key={key}
            checked={others.includes(key)}
            onCheckedChange={(c) =>
              form.setValue(
                "other_activities",
                c === true ? [...others, key] : others.filter((x) => x !== key),
                { shouldDirty: true },
              )
            }
            label={t(`onboarding.activities.other.${key}`)}
          />
        ))}
      </fieldset>
    </div>
  );
}

export function CommuteSection({ form }: { form: Form }) {
  const o = useOptions();
  const { errors } = form.formState;
  const share = form.watch("share_commute");
  const mode = form.watch("commute_mode");
  const vehicle = o.private_vehicle_modes.includes(mode);
  return (
    <div className="space-y-5">
      <Controller
        control={form.control}
        name="share_commute"
        render={({ field }) => (
          <Toggle
            checked={field.value}
            onCheckedChange={field.onChange}
            label={t("onboarding.commute.share")}
            description={share ? undefined : t("onboarding.commute.skipNote")}
          />
        )}
      />
      {share ? (
        <div className="space-y-5">
          <Field
            id="commute_mode"
            label={t("onboarding.commute.mode")}
            error={errors.commute_mode?.message}
            required
          >
            {(p) => (
              <Select {...p} {...form.register("commute_mode")}>
                <option value="">{t("validation.chooseOne")}</option>
                {o.commute_modes.map((m) => (
                  <option key={m} value={m}>
                    {t(`onboarding.commute.modeOptions.${m}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="commute_distance"
              label={t("onboarding.commute.distance")}
              error={errors.commute_distance?.message}
              required
            >
              {(p) => (
                <Input
                  {...p}
                  inputMode="decimal"
                  autoComplete="off"
                  {...form.register("commute_distance")}
                />
              )}
            </Field>
            <Field
              id="commute_trips"
              label={t("onboarding.commute.trips")}
              hint={t("onboarding.commute.tripsHint")}
              error={errors.commute_trips?.message}
              required
            >
              {(p) => (
                <Input
                  {...p}
                  inputMode="decimal"
                  autoComplete="off"
                  {...form.register("commute_trips")}
                />
              )}
            </Field>
          </div>
          {vehicle ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="commute_vehicle" label={t("onboarding.commute.vehicle")} optional>
                {(p) => (
                  <Select {...p} {...form.register("commute_vehicle")}>
                    <option value="">{t("onboarding.commute.unspecified")}</option>
                    {o.vehicle_types.map((v) => (
                      <option key={v} value={v}>
                        {t(`onboarding.commute.vehicleOptions.${v}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field id="commute_fuel" label={t("onboarding.commute.fuel")} optional>
                {(p) => (
                  <Select {...p} {...form.register("commute_fuel")}>
                    <option value="">{t("onboarding.commute.unspecified")}</option>
                    {o.fuel_types.map((v) => (
                      <option key={v} value={v}>
                        {t(`onboarding.commute.fuelOptions.${v}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          ) : null}
          <Field
            id="commute_occupancy"
            label={t("onboarding.commute.occupancy")}
            error={errors.commute_occupancy?.message}
            required
          >
            {(p) => (
              <Input
                {...p}
                inputMode="numeric"
                autoComplete="off"
                className="max-w-32"
                {...form.register("commute_occupancy")}
              />
            )}
          </Field>
        </div>
      ) : null}
    </div>
  );
}

const SLIDER_STEP = 500;

export function BudgetSection({ form }: { form: Form }) {
  const o = useOptions();
  const share = form.watch("share_budget");
  const budget = form.watch("budget");
  const sliderMax = Math.min(o.max_monthly_budget, 20000);
  const numeric = Number(budget);
  return (
    <div className="space-y-5">
      <Controller
        control={form.control}
        name="share_budget"
        render={({ field }) => (
          <Toggle
            checked={field.value}
            onCheckedChange={field.onChange}
            label={t("onboarding.budget.share")}
            description={share ? undefined : t("onboarding.budget.skipNote")}
          />
        )}
      />
      {share ? (
        <div className="space-y-4">
          <Field
            id="budget"
            label={t("onboarding.budget.amount")}
            error={form.formState.errors.budget?.message}
            required
          >
            {(p) => (
              <Input
                {...p}
                inputMode="numeric"
                autoComplete="off"
                className="max-w-48"
                {...form.register("budget")}
              />
            )}
          </Field>
          <div>
            <Slider
              aria-label={t("onboarding.budget.amount")}
              min={0}
              max={sliderMax}
              step={SLIDER_STEP}
              value={[Number.isFinite(numeric) ? Math.min(numeric, sliderMax) : 0]}
              onValueChange={([v]) =>
                form.setValue("budget", String(v ?? 0), { shouldDirty: true, shouldValidate: true })
              }
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function LocationSection({ form }: { form: Form }) {
  return (
    <Controller
      control={form.control}
      name="location"
      render={({ field, fieldState }) => (
        <LocationPicker
          value={field.value}
          onChange={(v) => field.onChange(v)}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function PreferencesSection({ form }: { form: Form }) {
  const o = useOptions();
  return (
    <div className="space-y-5">
      <Controller
        control={form.control}
        name="preferred_language"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">{t("household.language")}</legend>
            <RadioGroup
              value={field.value}
              onValueChange={field.onChange}
              aria-label={t("household.language")}
            >
              {o.supported_languages.map((lang) => (
                <RadioOption
                  key={lang}
                  value={lang}
                  label={t(`household.languageOptions.${lang}`)}
                  disabled={lang !== "en"}
                  description={lang !== "en" ? t("household.languageUnavailable") : undefined}
                />
              ))}
            </RadioGroup>
          </fieldset>
        )}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="distance_unit" label={t("settings.app.distance")}>
          {(p) => (
            <Select {...p} {...form.register("distance_unit")}>
              {o.distance_units.map((u) => (
                <option key={u} value={u}>
                  {t(`settings.app.units.${u}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="temperature_unit" label={t("settings.app.temperature")}>
          {(p) => (
            <Select {...p} {...form.register("temperature_unit")}>
              {o.temperature_units.map((u) => (
                <option key={u} value={u}>
                  {t(`settings.app.units.${u}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
    </div>
  );
}
