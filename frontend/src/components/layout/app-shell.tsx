"use client";

import { Bell, LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { t } from "@/lib/i18n";
import { LanguageSwitcher } from "./language-switcher";
import { NavList } from "./nav-list";

export function AppShell({ email, children }: { email: string | null; children: React.ReactNode }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  // If the session ends (sign-out in another tab, refresh failure), leave the protected area.
  React.useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login?reason=session_ended");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  async function signOut() {
    setSigningOut(true);
    await getBrowserSupabase()?.auth.signOut();
    router.replace("/login?reason=logged_out");
    router.refresh();
  }

  return (
    <div className="min-h-dvh">
      <a href="#main" className="skip-link">
        {t("common.skipToContent")}
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-header items-center justify-between border-b border-border px-5">
          <Link href="/overview" aria-label={t("brand.name")} className="flex items-center gap-2">
            <BrandMark />
          </Link>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
            v1.0
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList />
        </div>
        {email ? (
          <div className="border-t border-border p-3">
            <Link
              href="/settings"
              className="flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-surface-muted"
              title={email}
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 font-serif text-xs font-bold text-primary">
                {email[0]?.toUpperCase() ?? "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{email}</p>
                <p className="truncate text-[10px] text-muted">{t("nav.settings")}</p>
              </div>
            </Link>
          </div>
        ) : null}
      </aside>

      <div className="lg:pl-sidebar">
        <header className="sticky top-0 z-20 flex h-header items-center gap-1.5 sm:gap-3 border-b border-border bg-surface/95 px-2.5 sm:px-4 backdrop-blur-none lg:px-8">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <Button
              variant="ghost"
              className="lg:hidden p-1.5"
              aria-label={t("common.openMenu")}
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
            <DialogContent title={t("brand.name")} side="left">
              <div className="mt-14 border-t border-border">
                <NavList onNavigate={() => setMenuOpen(false)} />
              </div>
            </DialogContent>
          </Dialog>
          <Link href="/overview" className="lg:hidden shrink-0" aria-label={t("brand.name")}>
            <BrandMark hideTextOnMobile />
          </Link>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-3 min-w-0">
            <LanguageSwitcher />
            <Link
              href="/notifications"
              className="relative shrink-0 rounded-md p-1.5 sm:p-2 text-muted hover:bg-surface-muted hover:text-foreground transition-colors"
              aria-label={t("nav.notifications")}
            >
              <Bell className="size-4" aria-hidden="true" />
              <span
                className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-warning ring-2 ring-surface"
                aria-hidden="true"
              />
            </Link>
            {email ? (
              <span className="hidden max-w-56 truncate text-sm text-muted md:inline" title={email}>
                {email}
              </span>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={signOut}
              loading={signingOut}
              aria-label={t("nav.signOut")}
              className="shrink-0 px-2 sm:px-3"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {signingOut ? t("nav.signingOut") : t("nav.signOut")}
              </span>
            </Button>
          </div>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-content px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
