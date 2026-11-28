"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { POST_LOGIN_PATH } from "@/config/auth";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/utils";
import { loginSchema, type LoginValues } from "@/lib/validation/auth";
import { describeAuthError } from "./auth-errors";

const NOTICES: Record<string, { tone: "info" | "warning"; key: string }> = {
  session_ended: { tone: "warning", key: "auth.notices.sessionEnded" },
  logged_out: { tone: "info", key: "auth.notices.loggedOut" },
  config: { tone: "warning", key: "auth.notices.config" },
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [formError, setFormError] = React.useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema()),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const reason = params.get("reason");
  const notice = reason ? NOTICES[reason] : undefined;
  const callbackFailed = params.get("error") === "callback";

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return setFormError(t("auth.errors.notConfigured"));
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) return setFormError(describeAuthError(error));
    } catch {
      return setFormError(t("auth.errors.network"));
    }
    router.replace(safeNextPath(params.get("next"), POST_LOGIN_PATH));
    router.refresh();
  }

  return (
    <form
      action="#"
      method="post"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      {notice ? <Alert tone={notice.tone}>{t(notice.key)}</Alert> : null}
      {callbackFailed ? <Alert tone="danger">{t("auth.errors.callbackFailed")}</Alert> : null}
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
      <Field
        id="password"
        label={t("auth.fields.password")}
        error={errors.password?.message}
        required
      >
        {(p) => (
          <PasswordInput {...p} autoComplete="current-password" {...form.register("password")} />
        )}
      </Field>
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="text-primary underline underline-offset-4">
          {t("auth.login.forgot")}
        </Link>
      </div>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        {isSubmitting ? t("auth.login.submitting") : t("auth.login.submit")}
      </Button>
      <p className="text-center text-sm text-muted">
        {t("auth.login.noAccount")}{" "}
        <Link href="/signup" className="font-medium text-primary underline underline-offset-4">
          {t("auth.login.signupLink")}
        </Link>
      </p>
    </form>
  );
}
