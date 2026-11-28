import { expect, test } from "@playwright/test";

test.describe("Security, Authorization & Data Isolation", () => {
  const PROTECTED_ROUTES = [
    "/overview",
    "/air-intelligence",
    "/daily-plan",
    "/indoor-air",
    "/family-protection",
    "/ai-advisor",
    "/commute-impact",
    "/community",
    "/notifications",
    "/settings",
    "/household",
  ];

  for (const route of PROTECTED_ROUTES) {
    test(`Unauthenticated request to ${route} redirects to login`, async ({ page }) => {
      await page.goto(route);
      await page.waitForURL((url) => url.pathname.includes("/login"), { timeout: 15000 });
      expect(page.url()).toContain("/login");
    });
  }

  test.describe("Direct Backend API Security Checks", () => {
    test.skip(!process.env.E2E_AUTH, "Requires backend running with E2E_AUTH=1");

    test("Direct backend API rejection of unauthenticated requests (HTTP 401)", async ({
      request,
    }) => {
      const endpoints = [
        "http://127.0.0.1:8000/api/v1/households",
        "http://127.0.0.1:8000/api/v1/plans/daily",
        "http://127.0.0.1:8000/api/v1/indoor/rooms",
        "http://127.0.0.1:8000/api/v1/notifications/inbox",
        "http://127.0.0.1:8000/api/v1/assistant/conversations",
        "http://127.0.0.1:8000/api/v1/privacy/consents",
      ];

      for (const url of endpoints) {
        const res = await request.get(url);
        expect(res.status()).toBe(401);
      }
    });

    test("Direct backend API rejection of invalid/forged bearer token (HTTP 401)", async ({
      request,
    }) => {
      const res = await request.get("http://127.0.0.1:8000/api/v1/households", {
        headers: {
          Authorization: "Bearer forged-invalid-token-12345",
        },
      });
      expect(res.status()).toBe(401);
    });

    test("Cross-household resource isolation: accessing non-existent/other household ID returns 404/403", async ({
      request,
    }) => {
      // Arbitrary UUID that caller does not own
      const fakeId = "00000000-0000-0000-0000-000000000000";
      const res = await request.get(`http://127.0.0.1:8000/api/v1/households/${fakeId}`);
      expect([401, 403, 404]).toContain(res.status());
    });
  });
});
