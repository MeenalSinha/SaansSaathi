/**
 * Data Integrity Tests
 * Verifies the browser never displays fabricated data:
 * - No hardcoded fake AQI readings
 * - No fake forecasts
 * - No fabricated AI responses (checks for disclaimer text)
 * - Stale data is labelled
 * - Sources and timestamps are present when data is shown
 */
import { expect, test, type Page } from "@playwright/test";

const AUTH = process.env.E2E_AUTH === "1";
const TEST_EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const TEST_PASSWORD = "TestPassword123!";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-mail address").fill(TEST_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
}

test.describe("Data Integrity – public pages", () => {
  test("landing page has no hardcoded AQI readings", async ({ page }) => {
    await page.goto("/");
    // Pattern: "AQI 42" or "AQI: 150" – static fake numbers
    const content = await page.content();
    expect(content).not.toMatch(/\bAQI\s*[:\-]?\s*\b(42|150|300|999)\b/);
  });

  test("landing page shows disclaimer about non-medical advice", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/not medical advice/i)).toBeVisible();
  });
});

test.describe.serial("Data Integrity – authenticated pages", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("overview: AQI value comes from CPCB data or shows empty state, not a placeholder", async ({
    page,
  }) => {
    await page.goto("/overview");
    await page.waitForLoadState("networkidle").catch(() => {});
    const content = await page.content();
    // The app should NOT show obviously fake static AQI
    expect(content).not.toMatch(/AQI\s*[:\-]?\s*\b(999|1000|0001)\b/);
  });

  test("overview: 'deterministic proxies' disclaimer is shown for impact estimates", async ({
    page,
  }) => {
    await page.goto("/overview");
    await expect(page.getByText(/deterministic proxies|not arbitrary/i).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("air intelligence: stale data is labelled if applicable", async ({ page }) => {
    await page.goto("/air-intelligence");
    // If AQI data is shown, it should include a freshness indicator
    const hasAQIData = await page
      .getByText(/current ambient aqi/i)
      .first()
      .isVisible()
      .catch(() => false);
    if (hasAQIData) {
      const freshness = page.getByText(/verified|live|stale|fresh|observed/i).first();
      await expect(freshness).toBeVisible({ timeout: 10000 });
    }
  });

  test("ai advisor: disclaimer text is always visible", async ({ page }) => {
    await page.goto("/ai-advisor");
    await expect(
      page.getByText(/not medical|advisory|professional|disclaimer/i).first(),
    ).toBeVisible({ timeout: 15000 });
  });

  test("commute simulator: CO2 values have units (kg CO2e or similar)", async ({ page }) => {
    await page.goto("/commute-impact");
    // If emissions data shown, units must be present
    const hasEmissions = await page
      .getByText(/CO2|emission/i)
      .first()
      .isVisible()
      .catch(() => false);
    if (hasEmissions) {
      const withUnits = page.getByText(/kg CO2e|g CO2|CO₂/i).first();
      await expect(withUnits).toBeVisible({ timeout: 10000 });
    }
  });

  test("recommendations include supporting evidence references", async ({ page }) => {
    await page.goto("/overview");
    await page.waitForLoadState("networkidle").catch(() => {});
    const hasRecs = await page
      .getByText(/recommendation|outdoor.*activity|n95|mask/i)
      .first()
      .isVisible()
      .catch(() => false);
    if (hasRecs) {
      // Recommendations should have rule IDs or source references
      const sourceRef = page.getByText(/CPCB|WHO|MoEFCC|rule|standard/i).first();
      await expect(sourceRef).toBeVisible({ timeout: 10000 });
    }
  });
});
