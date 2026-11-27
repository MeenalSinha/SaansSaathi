import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicConfig } from "@/config/env";

let instance: SupabaseClient | null = null;

/** Browser client. Uses only the public anon key; sessions live in SSR-managed cookies. */
export function getBrowserSupabase(): SupabaseClient | null {
  const cfg = getPublicConfig();
  if (!cfg.ok) return null;
  instance ??= createBrowserClient(cfg.config.supabaseUrl, cfg.config.supabaseAnonKey);
  return instance;
}
