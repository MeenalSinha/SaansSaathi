import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { OptionsProvider } from "@/components/layout/options-context";
import { ErrorState } from "@/components/ui/error-state";
import { ApiError } from "@/lib/api/client";
import { api } from "@/lib/api/endpoints";
import { getServerApi } from "@/lib/api/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { describeApiError } from "@/lib/api/messages";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getServerSupabase();
  const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  if (!data.user) redirect("/login?reason=session_ended");

  let options;
  try {
    options = await api.options(await getServerApi());
  } catch (error) {
    const message = describeApiError(error);
    return (
      <AppShell email={data.user.email ?? null}>
        <ErrorState
          title={t("errors.unavailable")}
          message={message}
          reference={error instanceof ApiError ? error.requestId : undefined}
        />
      </AppShell>
    );
  }
  return (
    <OptionsProvider options={options}>
      <AppShell email={data.user.email ?? null}>{children}</AppShell>
    </OptionsProvider>
  );
}
