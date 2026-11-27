"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { forgotSchema, type ForgotValues } from "@/lib/validation/auth";
import { describeAuthError } from "./auth-errors";
import { siteOrigin } from "./use-auth-form";

export function ForgotPasswordForm() {
  const [formError, setFormError] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema()),
    defaultValues: { email: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit({ email }: ForgotValues) {
    setFormError(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return setFormError(t("auth.errors.notConfigured"));
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteOrigin()}/auth/callback?next=/reset-password`,
      });
      // Rate-limit and network problems are surfaced; "unknown address" never is.
      if (error && (error.status === 429 || error.status === 0))
        return setFormError(describeAuthError(error));
      setSentTo(email);
    } catch {
      setFormError(t("auth.errors.network"));
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <Alert tone="success" title={t("auth.forgot.sentTitle")}>
          {t("auth.forgot.sentBody", { email: sentTo })}
        </Alert>
        <Link
          href="/login"
          className="text-sm font-medium text-primary underline underline-offset-4"
        >
          {t("auth.forgot.back")}
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Field id="email" label={t("auth.fields.email")} error={errors.email?.message} required>
        {(p) => (
          <Input
            {...p}
            type="email"
            autoComplete="email"
            inputMode="email"
            {...form.register("email")}
          />
        )}
      </Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        {isSubmitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-primary underline underline-offset-4">
          {t("auth.forgot.back")}
        </Link>
      </p>
    </form>
  );
}
