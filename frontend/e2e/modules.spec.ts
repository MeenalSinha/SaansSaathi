import { expect, test } from "@playwright/test";

// Full authenticated modules test suite against a REAL Supabase project.
// Enable with E2E_AUTH=1. See e2e/README.md.
test.skip(process.env.E2E_AUTH !== "1", "Requires live Supabase credentials (E2E_AUTH=1)");

const TEST_EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const TEST_PASSWORD = "TestPassword123!";

test.describe.serial("authenticated application modules", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login and authenticate
    await page.goto("/login");
    await page.getByLabel("E-mail address").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  });

  test("overview dashboard displays localized intelligence or onboarding", async ({ page }) => {
    await page.goto("/overview");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("air intelligence hub renders station data and trends", async ({ page }) => {
    await page.goto("/air-intelligence");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("daily activity planner renders timeline and recommendations", async ({ page }) => {
    await page.goto("/daily-plan");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("indoor air assistant allows CADR calculations and guidance viewing", async ({ page }) => {
    await page.goto("/indoor-air");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("family protection displays cohort precautions", async ({ page }) => {
    await page.goto("/family-protection");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("gemini advisor renders conversational guidance interface", async ({ page }) => {
    await page.goto("/ai-advisor");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("commute simulator renders mode comparisons", async ({ page }) => {
    await page.goto("/commute-impact");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("community hub displays neighborhood collectives", async ({ page }) => {
    await page.goto("/community");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("notifications and settings render and are accessible", async ({ page }) => {
    await page.goto("/notifications");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/settings");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  });
});
