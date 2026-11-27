import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.login.title") };

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("auth.login.title")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("auth.login.subtitle")}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
