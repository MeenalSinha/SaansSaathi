"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { useOptions } from "@/components/layout/options-context";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import { describeApiError, fieldErrors } from "@/lib/api/messages";
import type { HouseholdOut } from "@/lib/api/types";
import { t } from "@/lib/i18n";
import {
  buildFormSchema,
  formToProfile,
  householdToForm,
  type HouseholdFormValues,
} from "./form-model";
import {
  ActivitiesSection,
  BasicsSection,
  BudgetSection,
  CommuteSection,
  LocationSection,
  MembersSection,
  PreferencesSection,
} from "./sections";
import { CompletionCard } from "./completion-card";

export function HouseholdEditor({ household }: { household: HouseholdOut }) {
  const router = useRouter();
  const options = useOptions();
  const client = useApi();
  const { notify } = useToast();
  const [saved, setSaved] = React.useState(household);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [word, setWord] = React.useState("");

  const schema = React.useMemo(() => buildFormSchema(options), [options]);
  const form = useForm<HouseholdFormValues>({
    resolver: zodResolver(schema),
    defaultValues: householdToForm(saved),
    mode: "onTouched",
  });
  const dirty = form.formState.isDirty;
  const confirmWord = t("household.danger.confirmWord");

  React.useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  async function onSubmit(values: HouseholdFormValues) {
    setError(null);
    setSaving(true);
    try {
      const updated = await api.updateHousehold(
        client,
        saved.id,
        formToProfile(values, options) as never,
      );
      setSaved(updated);
      form.reset(householdToForm(updated));
      notify(t("household.saved"), "success");
      router.refresh();
    } catch (e) {
      const details = fieldErrors(e);
      const message = details.length
        ? details.map((d) => d.message).join(" ")
        : describeApiError(e);
      setError(`${t("household.saveFailed")} ${message}`);
      notify(t("household.saveFailed"), "danger");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    try {
      await api.deleteHousehold(client, saved.id);
      notify(t("household.danger.deleted"), "success");
      router.replace("/onboarding");
      router.refresh();
    } catch (e) {
      setDeleting(false);
      setDeleteOpen(false);
      notify(`${t("household.danger.failed")} ${describeApiError(e)}`, "danger");
    }
  }

  const section = (title: string, description: string | undefined, body: React.ReactNode) => (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="py-5">{body}</CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <CompletionCard completion={saved.completion} />
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        {section(t("household.sections.basics"), undefined, <BasicsSection form={form} />)}
        {section(
          t("household.sections.members"),
          t("onboarding.members.body"),
          <MembersSection form={form} />,
        )}
        {section(
          t("household.sections.activities"),
          t("onboarding.activities.body"),
          <ActivitiesSection form={form} />,
        )}
        {section(
          t("household.sections.commute"),
          t("onboarding.commute.body"),
          <CommuteSection form={form} />,
        )}
        {section(
          t("household.sections.budget"),
          t("onboarding.budget.body"),
          <BudgetSection form={form} />,
        )}
        {section(t("household.sections.location"), undefined, <LocationSection form={form} />)}
        {section(
          t("household.sections.preferences"),
          undefined,
          <PreferencesSection form={form} />,
        )}

        {error ? <Alert tone="danger">{error}</Alert> : null}
        <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-border bg-surface px-4 py-3 sm:-mx-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:-mx-8 lg:px-8">
          <p className="text-sm text-muted" aria-live="polite">
            {dirty ? <Badge tone="warning">{t("household.unsaved")}</Badge> : null}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="secondary"
              disabled={!dirty || saving}
              onClick={() => {
                form.reset(householdToForm(saved));
                setError(null);
              }}
            >
              {t("household.discard")}
            </Button>
            <Button type="submit" loading={saving} disabled={!dirty}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>
      </form>

      <Card className="border border-danger/30">
        <CardHeader>
          <CardTitle as="h2">{t("household.danger.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 py-5">
          <p className="max-w-prose text-sm text-muted">{t("household.danger.body")}</p>
          {saved.role === "owner" ? (
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
              {t("household.danger.action")}
            </Button>
          ) : (
            <Alert tone="info">{t("household.danger.ownerOnly")}</Alert>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(o) => {
          setDeleteOpen(o);
          if (!o) setWord("");
        }}
        title={t("household.danger.confirmTitle")}
        description={t("household.danger.confirmBody", { word: confirmWord })}
        confirmLabel={t("household.danger.action")}
        loading={deleting}
        confirmDisabled={word !== confirmWord}
        onConfirm={onDelete}
      >
        <Field id="delete-confirm" label={t("household.danger.confirmLabel")}>
          {(p) => (
            <Input
              {...p}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              autoComplete="off"
            />
          )}
        </Field>
      </ConfirmDialog>
    </div>
  );
}
