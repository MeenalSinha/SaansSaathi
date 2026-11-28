"use client";

import { Download, LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import { describeApiError } from "@/lib/api/messages";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function AccountActions({ email }: { email: string | null }) {
  const router = useRouter();
  const client = useApi();
  const { notify } = useToast();
  const [open, setOpen] = React.useState(false);
  const [word, setWord] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const confirmWord = t("household.danger.confirmWord");

  async function exportData() {
    setExporting(true);
    try {
      const data = await api.exportUserData(client);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `saanssaathi-export-${new Date().toISOString().substring(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify("Your data export is ready and downloading.", "success");
    } catch (e) {
      notify(`Export failed: ${describeApiError(e)}`, "danger");
    } finally {
      setExporting(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    await getBrowserSupabase()?.auth.signOut();
    router.replace("/login?reason=logged_out");
    router.refresh();
  }

  async function deleteAccount() {
    setBusy(true);
    try {
      await api.deleteAccount(client);
      await getBrowserSupabase()?.auth.signOut();
      router.replace("/login?reason=logged_out");
      router.refresh();
    } catch (e) {
      setBusy(false);
      setOpen(false);
      const message =
        e instanceof ApiError && e.code === "not_configured"
          ? t("settings.account.notEnabled")
          : e instanceof ApiError && e.status === 409
            ? t("settings.account.sharedHouseholds")
            : `${t("settings.account.failed")} ${describeApiError(e)}`;
      notify(message, "danger");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted">{t("settings.account.email")}</p>
        <p className="font-medium break-all text-sm sm:text-base">
          {email ?? t("common.notProvided")}
        </p>
      </div>
      <div className="rounded-lg border border-border bg-surface-subtle/50 p-4">
        <h3 className="font-sans text-sm font-semibold mb-1">{t("settings.language.title")}</h3>
        <p className="text-xs text-muted mb-3">{t("common.selectLanguage")}</p>
        <LanguageSwitcher />
      </div>
      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={signOut}
          loading={signingOut}
          className="w-full sm:w-auto"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {t("settings.account.signOut")}
        </Button>
        <Button
          variant="secondary"
          onClick={exportData}
          loading={exporting}
          className="w-full sm:w-auto"
        >
          <Download className="size-4" aria-hidden="true" />
          Export My Data (DPDP / GDPR)
        </Button>
      </div>
      <div className="border-t border-border pt-5">
        <h3 className="font-sans text-base font-semibold">{t("settings.account.deleteTitle")}</h3>
        <p className="mb-3 mt-1 max-w-prose text-sm text-muted">
          {t("settings.account.deleteBody")}
        </p>
        <Button variant="danger" onClick={() => setOpen(true)}>
          <Trash2 className="size-4" aria-hidden="true" />
          {t("settings.account.deleteAction")}
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setWord("");
        }}
        title={t("settings.account.confirmTitle")}
        description={t("settings.account.confirmBody", { word: confirmWord })}
        confirmLabel={t("settings.account.deleteAction")}
        loading={busy}
        confirmDisabled={word !== confirmWord}
        onConfirm={deleteAccount}
      >
        <Field id="account-delete-confirm" label={t("household.danger.confirmLabel")}>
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
