import { getPublicConfig } from "@/config/env";
import { getServerSupabase } from "@/lib/supabase/server";
import { ApiClient } from "./client";

/** Server-side API client; forwards the signed-in user's access token. */
export async function getServerApi(): Promise<ApiClient> {
  const cfg = getPublicConfig();
  const supabase = await getServerSupabase();
  return new ApiClient({
    baseUrl: cfg.ok ? cfg.config.apiBaseUrl : null,
    getToken: async () => (await supabase?.auth.getSession())?.data.session?.access_token ?? null,
  });
}
