/**
 * Journey I — Community Hub
 * Journey J — Notifications
 * Journey K — Privacy & Settings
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

test.describe.serial("Community Hub", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("renders a main H1 heading", async ({ page }) => {
    await page.goto("/community");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15000,
    });
  });

  test("shows community groups or empty state", async ({ page }) => {
    await page.goto("/community");
    const contentEl = page
      .getByText(/group|community|neighbourhood|pollution|report|initiative|join/i)
      .first();
    await expect(contentEl).toBeVisible({ timeout: 15000 });
  });

  test("shows no horizontal overflow", async ({ page }) => {
    await page.goto("/community");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe.serial("Notifications", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("renders a main H1 heading", async ({ page }) => {
    await page.goto("/notifications");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15000,
    });
  });

  test("notification inbox or empty state is shown", async ({ page }) => {
    await page.goto("/notifications");
    const content = page
      .getByText(/notification|alert|inbox|briefing|no notification|quiet hours/i)
      .first();
    await expect(content).toBeVisible({ timeout: 15000 });
  });

  test("notification preferences section is present", async ({ page }) => {
    await page.goto("/notifications");
    const prefs = page.getByText(/quiet hours|preference|briefing time|severity|email/i).first();
    await expect(prefs).toBeVisible({ timeout: 15000 });
  });

  test("can toggle between notification tabs or sections", async ({ page }) => {
    await page.goto("/notifications");
    // Try clicking any tab-like elements
    const tabs = page.getByRole("tab");
    const tabCount = await tabs.count();
    if (tabCount > 0) {
      await tabs.first().click();
      await page.waitForTimeout(500);
      // Page should still be on /notifications
      await expect(page).toHaveURL(/\/notifications/);
    }
  });

  test("mark all read button is functional if notifications exist", async ({ page }) => {
    await page.goto("/notifications");
    const markAllBtn = page.getByRole("button", { name: /mark all|read all/i });
    if (await markAllBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await markAllBtn.click();
      // Should succeed without page navigation
      await page.waitForTimeout(1000);
      await expect(page).toHaveURL(/\/notifications/);
    }
  });

  test("shows no horizontal overflow", async ({ page }) => {
    await page.goto("/notifications");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe.serial("Settings & Privacy", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("renders a main H1 heading", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15000,
    });
  });

  test("account section is visible", async ({ page }) => {
    await page.goto("/settings");
    const accountSection = page.getByText(/account|email|password|sign out/i).first();
    await expect(accountSection).toBeVisible({ timeout: 15000 });
  });

  test("privacy section is visible", async ({ page }) => {
    await page.goto("/settings");
    const privacySection = page.getByText(/privacy|data|export|erasure|DPDP|RLS/i).first();
    await expect(privacySection).toBeVisible({ timeout: 15000 });
  });

  test("household settings link navigates to /household", async ({ page }) => {
    await page.goto("/settings");
    const householdLink = page.getByRole("link", { name: /household|profile/i }).first();
    if (await householdLink.isVisible({ timeout: 5000 }).catch(() => false)) {
      await householdLink.click();
      await expect(page).toHaveURL(/\/household/, { timeout: 10000 });
    }
  });

  test("shows no horizontal overflow", async ({ page }) => {
    await page.goto("/settings");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
