import { z } from "zod";

const schema = z.object({
  appName: z.string().min(1),
  apiBaseUrl: z.url(),
  supabaseUrl: z.url(),
  supabaseAnonKey: z.string().min(20),
  siteUrl: z.url().optional(),
});

export type PublicConfig = z.infer<typeof schema>;
export type ConfigResult = { ok: true; config: PublicConfig } | { ok: false; missing: string[] };

const NAMES: Record<keyof PublicConfig, string> = {
  appName: "NEXT_PUBLIC_APP_NAME",
  apiBaseUrl: "NEXT_PUBLIC_API_BASE_URL",
  supabaseUrl: "NEXT_PUBLIC_SUPABASE_URL",
  supabaseAnonKey: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  siteUrl: "NEXT_PUBLIC_SITE_URL",
};

/** Validates raw values. Next.js only inlines NEXT_PUBLIC_* when referenced statically, so the
 * caller passes them explicitly (see getPublicConfig). Never substitutes fallback values. */
export function validateConfig(raw: Record<keyof PublicConfig, string | undefined>): ConfigResult {
  const cleaned = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, v && v.trim() !== "" ? v.trim() : undefined]),
  );
  const parsed = schema.safeParse(cleaned);
  if (parsed.success) return { ok: true, config: parsed.data };
  const keys = new Set(parsed.error.issues.map((i) => String(i.path[0])));
  return { ok: false, missing: [...keys].map((k) => NAMES[k as keyof PublicConfig] ?? k) };
}

export function getPublicConfig(): ConfigResult {
  return validateConfig({
    appName: process.env.NEXT_PUBLIC_APP_NAME,
    apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  });
}
