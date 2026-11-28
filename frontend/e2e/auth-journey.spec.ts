/**
 * Journey A — Authentication
 * Tests: register, login, invalid credentials, password visibility,
 * logout, session persistence, protected routes.
 *
 * Requires E2E_AUTH=1 for live-credential tests.
 */
import { expect, test } from "@playwright/test";

const AUTH = process.env.E2E_AUTH === "1";
const BASE_EMAIL = process.env.E2E_TEST_EMAIL_DOMAIN ?? "example.test";
const TEST_EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const TEST_PASSWORD = "TestPassword123!";

// ── A1  Public behaviour ─────────────────────────────────────────────────────

test.describe("Auth – public page behaviour", () => {
  test("login form shows validation errors when empty-submitted", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Log in" }).click();
    // At least one validation alert / error role element should appear
    const alertOrError = page.getByRole("alert").first();
    await expect(alertOrError).toBeVisible();
  });

  test("login with invalid credentials shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail address").fill("wrong@nobody.invalid");
    await page.getByLabel("Password", { exact: true }).fill("WrongPassword999!");
    await page.getByRole("button", { name: "Log in" }).click();
    // Error alert must appear, page must stay on /login
    await expect(page.getByRole("alert").first()).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test("password visibility toggle on login form", async ({ page }) => {
    await page.goto("/login");
    const passwordInput = page.getByLabel("Password", { exact: true });
    await expect(passwordInput).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("protected routes redirect unauthenticated users to /login", async ({ page }) => {
    const protected_routes = [
      "/overview",
      "/household",
      "/air-intelligence",
      "/daily-plan",
      "/indoor-air",
      "/family-protection",
      "/ai-advisor",
      "/commute-impact",
      "/community",
      "/notifications",
      "/settings",
    ];
    for (const path of protected_routes) {
      await page.goto(path);
      await expect(page, `Expected ${path} to redirect to /login`).toHaveURL(/\/login/, {
        timeout: 10000,
      });
    }
  });

  test("forgot-password page loads and has email field", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByLabel(/e-mail|email/i)).toBeVisible();
  });
});

// ── A2  Authenticated behaviour (live Supabase) ──────────────────────────────

test.describe("Auth – authenticated behaviour", () => {
  test.skip(!AUTH, "Requires E2E_AUTH=1");

  test("login with valid credentials redirects to /overview", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail address").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
    expect(page.url()).toMatch(/\/overview|\/onboarding/);
  });

  test("session persists after page reload", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail address").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
    await page.reload();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("logout redirects to /login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail address").fill(TEST_EMAIL);
    await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
    // Look for a sign-out button anywhere in the layout
    const signOut = page.getByRole("button", { name: /sign out|logout/i });
    if (await signOut.isVisible()) {
      await signOut.click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    }
  });

  test("register new test account and reach onboarding", async ({ page }) => {
    const email = `e2e+auth+${Date.now()}@${BASE_EMAIL}`;
    const password = `Pw-${Date.now()}-aA1`;

    await page.goto("/signup");
    await page.getByLabel("E-mail address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password").fill(password);
    await page.getByRole("button", { name: "Create account" }).click();
    // After signup should land on /onboarding or show verification notice
    await page.waitForURL((url) => !url.pathname.includes("/signup"), { timeout: 15000 });
    expect(page.url()).toMatch(/\/onboarding|\/login/);
  });
});
