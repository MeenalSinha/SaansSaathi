import { describe, expect, it } from "vitest";
import { validateConfig } from "./env";

const valid = {
  appName: "SaansSaathi",
  apiBaseUrl: "http://localhost:8000/api/v1",
  supabaseUrl: "https://project.example",
  supabaseAnonKey: "x".repeat(40),
  siteUrl: undefined,
};

describe("validateConfig", () => {
  it("accepts a complete configuration", () => {
    expect(validateConfig(valid).ok).toBe(true);
  });
  it("reports exactly which public variables are missing, never fabricating values", () => {
    const r = validateConfig({ ...valid, supabaseUrl: "", supabaseAnonKey: undefined });
    expect(r).toEqual({
      ok: false,
      missing: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
    });
  });
  it("rejects malformed URLs", () => {
    const r = validateConfig({ ...valid, apiBaseUrl: "not a url" });
    expect(r).toEqual({ ok: false, missing: ["NEXT_PUBLIC_API_BASE_URL"] });
  });
});
