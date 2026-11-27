"use client";

import { LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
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
  const [signingOut, setSigningOut] = React.useState(false);
  const confirmWord = t("household.danger.confirmWord");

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
        <p className="font-medium">{email ?? t("common.notProvided")}</p>
      </div>
      <Button variant="secondary" onClick={signOut} loading={signingOut}>
        <LogOut className="size-4" aria-hidden="true" />
        {t("settings.account.signOut")}
      </Button>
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
