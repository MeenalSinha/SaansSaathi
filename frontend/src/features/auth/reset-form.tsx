"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { PASSWORD_MIN_LENGTH, POST_LOGIN_PATH } from "@/config/auth";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { resetSchema, type ResetValues } from "@/lib/validation/auth";
import { describeAuthError } from "./auth-errors";

type Phase = "checking" | "ready" | "no_session" | "done";

export function ResetPasswordForm() {
  const router = useRouter();
  const [phase, setPhase] = React.useState<Phase>("checking");
  const [formError, setFormError] = React.useState<string | null>(null);
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema()),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  // The recovery link was exchanged for a session by /auth/callback; no session means no valid link.
  React.useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return setPhase("no_session");
    void supabase.auth.getUser().then(({ data }) => setPhase(data.user ? "ready" : "no_session"));
  }, []);

  async function onSubmit(values: ResetValues) {
    setFormError(null);
    try {
      const { error } = await getBrowserSupabase()!.auth.updateUser({ password: values.password });
      if (error) return setFormError(describeAuthError(error));
      setPhase("done");
    } catch {
      setFormError(t("auth.errors.network"));
    }
  }

  if (phase === "checking") return <Spinner />;
  if (phase === "no_session") {
    return (
      <div className="space-y-4">
        <Alert tone="warning" title={t("auth.reset.noSessionTitle")}>
          {t("auth.reset.noSessionBody")}
        </Alert>
        <Button asChild>
          <Link href="/forgot-password">{t("auth.reset.requestNew")}</Link>
        </Button>
      </div>
    );
  }
  if (phase === "done") {
    return (
      <div className="space-y-4">
        <Alert tone="success" title={t("auth.reset.successTitle")}>
          {t("auth.reset.successBody")}
        </Alert>
        <Button
          onClick={() => {
            router.replace(POST_LOGIN_PATH);
            router.refresh();
          }}
        >
          {t("auth.reset.continue")}
        </Button>
      </div>
    );
  }
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Field
        id="password"
        label={t("auth.fields.newPassword")}
        hint={t("auth.signup.passwordHint", { min: PASSWORD_MIN_LENGTH })}
        error={errors.password?.message}
        required
      >
        {(p) => <PasswordInput {...p} autoComplete="new-password" {...form.register("password")} />}
      </Field>
      <Field
        id="confirmPassword"
        label={t("auth.fields.confirmPassword")}
        error={errors.confirmPassword?.message}
        required
      >
        {(p) => (
          <PasswordInput {...p} autoComplete="new-password" {...form.register("confirmPassword")} />
        )}
      </Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        {isSubmitting ? t("auth.reset.submitting") : t("auth.reset.submit")}
      </Button>
    </form>
  );
}
