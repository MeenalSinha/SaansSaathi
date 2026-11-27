import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/features/auth/forgot-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.forgot.title") };

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("auth.forgot.title")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("auth.forgot.subtitle")}</p>
      <Suspense>
        <ForgotPasswordForm />
      </Suspense>
    </>
  );
}
