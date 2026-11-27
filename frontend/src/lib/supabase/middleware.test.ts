// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let user: { id: string } | null = null;
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
}));

const env = {
  NEXT_PUBLIC_APP_NAME: "SaansSaathi",
  NEXT_PUBLIC_API_BASE_URL: "http://api.test/api/v1",
  NEXT_PUBLIC_SUPABASE_URL: "https://p.example",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "k".repeat(40),
};
beforeEach(() => {
  user = null;
  Object.assign(process.env, env);
});

async function run(path: string) {
  const { updateSession } = await import("./middleware");
  return updateSession(new NextRequest(new URL(path, "http://localhost:3000")));
}

describe("route protection", () => {
  it.each(["/overview", "/household", "/settings", "/onboarding", "/household/anything"])(
    "redirects unauthenticated %s to login with next",
    async (path) => {
      const res = await run(path);
      expect(res.status).toBe(307);
      const loc = new URL(res.headers.get("location")!);
      expect(loc.pathname).toBe("/login");
      expect(loc.searchParams.get("next")).toBe(path);
    },
  );
  it.each(["/", "/login", "/signup", "/forgot-password", "/reset-password", "/status"])(
    "allows unauthenticated %s",
    async (path) => {
      expect((await run(path)).status).toBe(200);
    },
  );
  it("sends signed-in users away from login and signup", async () => {
    user = { id: "u1" };
    for (const p of ["/login", "/signup"]) {
      const res = await run(p);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/overview");
    }
  });
  it("lets signed-in users reach protected pages and the password reset page", async () => {
    user = { id: "u1" };
    for (const p of ["/overview", "/household", "/settings", "/reset-password"])
      expect((await run(p)).status).toBe(200);
  });
  it("fails closed when configuration is missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const res = await run("/overview");
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).searchParams.get("reason")).toBe("config");
  });
});
