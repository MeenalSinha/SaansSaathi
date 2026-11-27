import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/features/auth/reset-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.reset.title") };

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("auth.reset.title")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("auth.reset.subtitle")}</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
