import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicConfig } from "@/config/env";

/** Server-component / route-handler client. Reads and refreshes the session cookie. */
export async function getServerSupabase(): Promise<SupabaseClient | null> {
  const cfg = getPublicConfig();
  if (!cfg.ok) return null;
  const store = await cookies();
  return createServerClient(cfg.config.supabaseUrl, cfg.config.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the middleware refreshes cookies instead.
        }
      },
    },
  });
}
