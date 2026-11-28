import { expect, test, type Page } from "@playwright/test";
import * as path from "path";

const AUTH = process.env.E2E_AUTH === "1";
const TEST_EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const TEST_PASSWORD = "TestPassword123!";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "../docs/testing/browser-screenshots");

// Helper to login
async function loginUser(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");
  await page.getByLabel("E-mail address").fill(TEST_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}

test.describe("Comprehensive Browser Testing & Screenshot Suite", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // 1. Landing Page
  test("1. Landing page verification & screenshot", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle").catch(() => {});
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Understand the air your household breathes",
    );
    await expect(page.getByText("not medical advice")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01_landing_desktop_1440.png"),
      fullPage: true,
    });
  });

  // 2. Authentication Pages
  test("2. Auth pages verification & screenshots", async ({ page }) => {
    test.slow();
    // Login
    await page.goto("/login");
    await expect(page.getByLabel("E-mail address")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02_login_desktop.png") });

    // Login validation
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02b_login_validation.png") });

    // Password visibility toggle
    await page.getByLabel("Password", { exact: true }).fill("Secret123!");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02c_password_visibility.png") });

    // Signup
    await page.goto("/signup");
    await expect(page.getByLabel("E-mail address")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03_signup_desktop.png") });

    // Forgot Password
    await page.goto("/forgot-password");
    await expect(page.getByLabel(/e-mail/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04_forgot_password_desktop.png") });

    // Status
    await page.goto("/status");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05_system_status_desktop.png") });
  });

  // 3-13. Authenticated App Pages
  test.describe.serial("Authenticated Modules", () => {
    test.skip(!AUTH, "Requires E2E_AUTH=1 and active backend/Supabase");

    test("3. Authenticated Overview page & interactions", async ({ page }) => {
      await loginUser(page);
      await page.goto("/overview");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "06_overview_dashboard_desktop.png"),
        fullPage: true,
      });
    });

    test("4. Air Intelligence Hub & AQI details", async ({ page }) => {
      await loginUser(page);
      await page.goto("/air-intelligence");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "07_air_intelligence_desktop.png"),
        fullPage: true,
      });
    });

    test("5. Daily Activity Planner", async ({ page }) => {
      await loginUser(page);
      await page.goto("/daily-plan");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });

      // Check for interactive buttons like generate plan
      const genButton = page.getByRole("button", { name: /generate|refresh/i }).first();
      if (await genButton.isVisible().catch(() => false)) {
        await genButton.click();
        await page.waitForTimeout(2000);
      }
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "08_daily_planner_desktop.png"),
        fullPage: true,
      });
    });

    test("6. Indoor Air Assistant & CADR calculation", async ({ page }) => {
      await loginUser(page);
      await page.goto("/indoor-air");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "09_indoor_air_assistant_desktop.png"),
        fullPage: true,
      });
    });

    test("7. Family Protection module", async ({ page }) => {
      await loginUser(page);
      await page.goto("/family-protection");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "10_family_protection_desktop.png"),
        fullPage: true,
      });
    });

    test("8. Gemini AI Advisor interface", async ({ page }) => {
      await loginUser(page);
      await page.goto("/ai-advisor");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "11_gemini_ai_advisor_desktop.png"),
        fullPage: true,
      });
    });

    test("9. Commute & Impact Simulator", async ({ page }) => {
      await loginUser(page);
      await page.goto("/commute-impact");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "12_commute_impact_desktop.png"),
        fullPage: true,
      });
    });

    test("10. Community Hub", async ({ page }) => {
      await loginUser(page);
      await page.goto("/community");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "13_community_hub_desktop.png"),
        fullPage: true,
      });
    });

    test("11. Notifications & Weekly Reports", async ({ page }) => {
      await loginUser(page);
      await page.goto("/notifications");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "14_notifications_desktop.png"),
        fullPage: true,
      });
    });

    test("12. Settings & Privacy", async ({ page }) => {
      await loginUser(page);
      await page.goto("/settings");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "15_settings_privacy_desktop.png"),
        fullPage: true,
      });
    });

    test("13. Household Profile", async ({ page }) => {
      await loginUser(page);
      await page.goto("/household");
      await page.waitForLoadState("networkidle").catch(() => {});
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "16_household_profile_desktop.png"),
        fullPage: true,
      });
    });
  });
});

test.describe("Mobile Viewport Screenshots (390x844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Mobile Landing Page", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "17_landing_mobile_390.png"),
      fullPage: true,
    });
  });

  test("Mobile Overview Dashboard", async ({ page }) => {
    test.skip(!AUTH, "Requires E2E_AUTH=1 and active backend/Supabase");
    await loginUser(page);
    await page.goto("/overview");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "18_overview_mobile_390.png"),
      fullPage: true,
    });
  });

  test("Mobile Air Intelligence", async ({ page }) => {
    test.skip(!AUTH, "Requires E2E_AUTH=1 and active backend/Supabase");
    await loginUser(page);
    await page.goto("/air-intelligence");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "19_air_intelligence_mobile_390.png"),
      fullPage: true,
    });
  });
});
