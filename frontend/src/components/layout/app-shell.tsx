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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-sidebar overflow-y-auto border-r border-border bg-surface lg:block">
        <div className="flex h-header items-center border-b border-border px-5">
          <Link href="/overview" aria-label={t("brand.name")}>
            <BrandMark />
          </Link>
        </div>
        <NavList />
      </aside>

      <div className="lg:pl-sidebar">
        <header className="sticky top-0 z-20 flex h-header items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-none lg:px-8">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <Button
              variant="ghost"
              className="lg:hidden"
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
          <Link href="/overview" className="lg:hidden" aria-label={t("brand.name")}>
            <BrandMark />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/notifications"
              className="relative rounded-md p-2 text-muted hover:bg-surface-subtle hover:text-foreground transition-colors"
              aria-label={t("nav.notifications")}
            >
              <Bell className="size-5" aria-hidden="true" />
            </Link>
            {email ? (
              <span className="hidden max-w-56 truncate text-sm text-muted md:inline" title={email}>
                {email}
              </span>
            ) : null}
            <Button variant="secondary" size="sm" onClick={signOut} loading={signingOut}>
              <LogOut className="size-4" aria-hidden="true" />
              {signingOut ? t("nav.signingOut") : t("nav.signOut")}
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
