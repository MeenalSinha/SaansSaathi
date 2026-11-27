import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/features/auth/signup-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.signup.title") };

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("auth.signup.title")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("auth.signup.subtitle")}</p>
      <Suspense>
        <SignupForm />
      </Suspense>
    </>
  );
}
