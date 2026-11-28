"use client";

import { useMemo } from "react";
import { getPublicConfig } from "@/config/env";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { ApiClient } from "./client";

export function useApi(): ApiClient {
  return useMemo(() => getBrowserApi(), []);
}

export function getBrowserApi(): ApiClient {
  const cfg = getPublicConfig();
  return new ApiClient({
    baseUrl: cfg.ok ? cfg.config.apiBaseUrl : null,
    getToken: async () => {
      const { data } = (await getBrowserSupabase()?.auth.getSession()) ?? {
        data: { session: null },
      };
      return data.session?.access_token ?? null;
    },
  });
}
