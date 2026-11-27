"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { useOptions } from "@/components/layout/options-context";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import { describeApiError, fieldErrors } from "@/lib/api/messages";
import { t, tList } from "@/lib/i18n";
import {
  buildFormSchema,
  emptyForm,
  formToCreate,
  STEP_FIELDS,
  type HouseholdFormValues,
} from "./form-model";
import { ReviewTable } from "./review";
import {
  ActivitiesSection,
  BasicsSection,
  BudgetSection,
  CommuteSection,
  LocationSection,
  MembersSection,
} from "./sections";

const STEPS = [
  "basics",
  "members",
  "activities",
  "commute",
  "budget",
  "location",
  "review",
] as const;
type Step = (typeof STEPS)[number];

export function OnboardingWizard() {
  const router = useRouter();
  const options = useOptions();
  const client = useApi();
  const { notify } = useToast();
  const [index, setIndex] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const done = React.useRef(false);
  // One id per wizard session: a double submit or retry returns the same household (idempotent).
  const requestId = React.useRef<string>(crypto.randomUUID());
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  const schema = React.useMemo(() => buildFormSchema(options), [options]);
  const form = useForm<HouseholdFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyForm(options),
    mode: "onTouched",
  });
  const step: Step = STEPS[index] ?? "basics";
  const values = form.watch();

  // Warn before leaving with unsaved wizard data.
  React.useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty && !done.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [form.formState.isDirty]);

  React.useEffect(() => headingRef.current?.focus(), [index]);

  async function next() {
    const fields = STEP_FIELDS[step] ?? [];
    const ok = fields.length === 0 || (await form.trigger(fields));
    if (ok) setIndex((i) => Math.min(STEPS.length - 1, i + 1));
  }

  async function save() {
    if (saving) return;
    setSaveError(null);
    const ok = await form.trigger();
    if (!ok) {
      const firstBad = (Object.keys(STEP_FIELDS) as Step[]).findIndex((s) =>
        (STEP_FIELDS[s] ?? []).some((f) => form.formState.errors[f]),
      );
      if (firstBad >= 0) setIndex(firstBad);
      return;
    }
    setSaving(true);
    try {
      await api.createHousehold(client, formToCreate(form.getValues(), options, requestId.current));
      done.current = true;
      notify(t("onboarding.saved"), "success");
      router.replace("/overview");
      router.refresh();
    } catch (e) {
      const details = fieldErrors(e);
      setSaveError(
        details.length
          ? details.map((d) => d.message).join(" ")
          : `${t("onboarding.saveFailed")} ${describeApiError(e)}`,
      );
      setSaving(false);
    }
  }

  const stepName = t(`onboarding.steps.${step}`);
  const titleKey: Record<Step, string> = {
    basics: "onboarding.basics.title",
    members: "onboarding.members.title",
    activities: "onboarding.activities.title",
    commute: "onboarding.commute.title",
    budget: "onboarding.budget.title",
    location: "onboarding.locationStep.title",
    review: "onboarding.review.title",
  };
  const bodyKey: Record<Step, string> = {
    basics: "onboarding.basics.body",
    members: "onboarding.members.body",
    activities: "onboarding.activities.body",
    commute: "onboarding.commute.body",
    budget: "onboarding.budget.body",
    location: "onboarding.locationStep.body",
    review: "onboarding.review.body",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">{t("onboarding.title")}</h1>
        <p className="text-muted">{t("onboarding.subtitle")}</p>
      </div>
      <nav aria-label={t("onboarding.title")}>
        <ol className="flex gap-1.5" role="list">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1" aria-current={i === index ? "step" : undefined}>
              <div
                className={
                  i <= index ? "h-1.5 rounded-full bg-primary" : "h-1.5 rounded-full bg-border"
                }
              />
              <span className="sr-only">{t(`onboarding.steps.${s}`)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-muted" aria-live="polite">
          {t("onboarding.stepOf", { current: index + 1, total: STEPS.length })}: {stepName}
        </p>
      </nav>

      <Card>
        <CardHeader>
          <CardTitle as="h2">
            <span ref={headingRef} tabIndex={-1} className="outline-none">
              {t(titleKey[step])}
            </span>
          </CardTitle>
          <CardDescription>{t(bodyKey[step])}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 py-5">
          {step === "basics" ? <BasicsSection form={form} /> : null}
          {step === "members" ? <MembersSection form={form} /> : null}
          {step === "activities" ? <ActivitiesSection form={form} /> : null}
          {step === "commute" ? <CommuteSection form={form} /> : null}
          {step === "budget" ? <BudgetSection form={form} /> : null}
          {step === "location" ? <LocationSection form={form} /> : null}
          {step === "review" ? (
            <div className="space-y-5">
              <ReviewTable values={values} />
              <div className="rounded-md bg-surface-muted p-4">
                <p className="text-sm font-semibold">{t("onboarding.review.collectedTitle")}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                  {tList<string>("onboarding.review.collected").map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              {saveError ? <Alert tone="danger">{saveError}</Alert> : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          variant="secondary"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0 || saving}
        >
          {t("common.back")}
        </Button>
        {step === "review" ? (
          <Button onClick={save} loading={saving}>
            {saving ? t("onboarding.review.saving") : t("onboarding.review.save")}
          </Button>
        ) : (
          <Button onClick={next}>{t("common.continue")}</Button>
        )}
      </div>
    </div>
  );
}
