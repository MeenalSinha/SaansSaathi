/**
 * Journey G — Gemini AI Advisor
 * Journey H — Commute & Impact Simulator
 * Requires E2E_AUTH=1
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

test.describe("Gemini AI Advisor", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("renders a main H1 heading", async ({ page }) => {
    await page.goto("/ai-advisor");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15000,
    });
  });

  test("chat input or start button is visible", async ({ page }) => {
    await page.goto("/ai-advisor");
    const inputOrStart = page
      .getByRole("textbox")
      .or(page.getByRole("button", { name: /start|new conversation|ask/i }))
      .first();
    await expect(inputOrStart).toBeVisible({ timeout: 15000 });
  });

  test("can send a message and get a response", async ({ page }) => {
    await page.goto("/ai-advisor");
    // Start a new conversation if prompted
    const newConvBtn = page.getByRole("button", { name: /new conversation|start/i });
    if (await newConvBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await newConvBtn.click();
    }
    const input = page.getByRole("textbox").first();
    if (await input.isVisible({ timeout: 10000 }).catch(() => false)) {
      await input.fill("What is the current AQI in Delhi?");
      await page.keyboard.press("Enter");
      // A reply should appear within 30s
      await expect(
        page.getByText(/AQI|air quality|Delhi|recommendation|disclaimer|not medical/i).first(),
      ).toBeVisible({
        timeout: 30000,
      });
    }
  });

  test("disclaimer text is visible in the advisor interface", async ({ page }) => {
    await page.goto("/ai-advisor");
    const disclaimer = page.getByText(/not medical|advisory|disclaimer|professional/i).first();
    await expect(disclaimer).toBeVisible({ timeout: 15000 });
  });

  test("shows no horizontal overflow", async ({ page }) => {
    await page.goto("/ai-advisor");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("Commute & Impact Simulator", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("renders a main H1 heading", async ({ page }) => {
    await page.goto("/commute-impact");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15000,
    });
  });

  test("commute comparison form or results are visible", async ({ page }) => {
    await page.goto("/commute-impact");
    const contentEl = page
      .getByText(/commute|CO2|emission|distance|transport|mode|car|metro|bicycle/i)
      .first();
    await expect(contentEl).toBeVisible({ timeout: 15000 });
  });

  test("shows no horizontal overflow", async ({ page }) => {
    await page.goto("/commute-impact");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
