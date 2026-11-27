import Link from "next/link";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <h1 className="text-3xl font-semibold">{t("errors.notFoundTitle")}</h1>
      <p className="mt-3 text-muted">{t("errors.notFoundBody")}</p>
      <Button asChild className="mt-6">
        <Link href="/">{t("errors.goHome")}</Link>
      </Button>
    </main>
  );
}
