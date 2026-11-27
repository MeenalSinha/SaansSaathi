"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PASSWORD_MIN_LENGTH, POST_SIGNUP_PATH } from "@/config/auth";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { signupSchema, type SignupValues } from "@/lib/validation/auth";
import { describeAuthError } from "./auth-errors";
import { siteOrigin } from "./use-auth-form";

export function SignupForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema()),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: SignupValues) {
    setFormError(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return setFormError(t("auth.errors.notConfigured"));
    try {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { emailRedirectTo: `${siteOrigin()}/auth/callback?next=${POST_SIGNUP_PATH}` },
      });
      if (error) return setFormError(describeAuthError(error));
      if (data.session) {
        router.replace(POST_SIGNUP_PATH);
        router.refresh();
      } else {
        // E-mail confirmation is enabled. The same message is shown whether or not the address
        // is already registered, so the form does not reveal which addresses have accounts.
        setSentTo(values.email);
      }
    } catch {
      setFormError(t("auth.errors.network"));
    }
  }

  if (sentTo) {
    return (
      <Alert tone="success" title={t("auth.signup.checkEmailTitle")}>
        {t("auth.signup.checkEmailBody", { email: sentTo })}
      </Alert>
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
      <Field
        id="password"
        label={t("auth.fields.password")}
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
        {isSubmitting ? t("auth.signup.submitting") : t("auth.signup.submit")}
      </Button>
      <p className="text-center text-sm text-muted">
        {t("auth.signup.haveAccount")}{" "}
        <Link href="/login" className="font-medium text-primary underline underline-offset-4">
          {t("auth.signup.loginLink")}
        </Link>
      </p>
    </form>
  );
}
