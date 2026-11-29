import { test, type Page } from "@playwright/test";
import * as path from "path";

const AUTH = process.env.E2E_AUTH === "1";
const TEST_EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const TEST_PASSWORD = "TestPassword123!";

const OUTPUT_DIR = path.resolve(process.cwd(), "../docs/demo/screenshots");

// CSS to hide dev badges/overlays and guarantee pristine demo visuals
const CLEANUP_CSS = `
  nextjs-portal, 
  [data-nextjs-toast], 
  [data-nextjs-dialog-overlay], 
  #nextjs-dev-tools-header,
  div[data-nextjs-dev-tools] { 
    display: none !important; 
  }
`;

async function applyCleanStyles(page: Page) {
  await page.addStyleTag({ content: CLEANUP_CSS }).catch(() => {});
}

async function navigateTo(page: Page, url: string) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await applyCleanStyles(page);
}

async function login(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.getByLabel("E-mail address").fill(TEST_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30000 });
  await page.waitForLoadState("domcontentloaded");
}

test.describe("Demo Video 1080p Screenshot Capture Suite", () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test("01 - Public Routes Capture", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Demo screenshots are captured at 1920x1080 desktop resolution only",
    );
    test.setTimeout(90_000);

    // 01: Landing Page
    await navigateTo(page, "/");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "01_landing.png"),
      fullPage: false,
    });

    // 01b: System Status
    await navigateTo(page, "/status");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "01b_system_status.png"),
      fullPage: false,
    });

    // 02: Signup
    await navigateTo(page, "/signup");
    await page.getByLabel("E-mail address").fill("delhi.family@saansaathi.in");
    await page.getByLabel("Password", { exact: true }).fill("BreatheSafe2026!");
    await page.getByLabel("Confirm password").fill("BreatheSafe2026!");
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "02_signup.png"),
      fullPage: false,
    });
  });

  test("02 - Authenticated Application Flow Capture", async ({ page }, testInfo) => {
    test.skip(!AUTH, "Requires E2E_AUTH=1 with live backend and Supabase credentials");
    test.skip(
      testInfo.project.name !== "desktop",
      "Demo screenshots are captured at 1920x1080 desktop resolution only",
    );
    test.setTimeout(240_000);

    // Perform single login for the entire authenticated walkthrough
    await login(page);

    // 02b: Onboarding Locality Selection & Wizard
    await navigateTo(page, "/household");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "02b_onboarding_locality.png"),
      fullPage: false,
    });

    // 03: Air Intelligence Dashboard
    await navigateTo(page, "/air-intelligence");
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "03_air_intelligence.png"),
      fullPage: false,
    });

    // 04: Family Protection Intelligence
    await navigateTo(page, "/family-protection");
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "04_family_protection.png"),
      fullPage: false,
    });

    // 05: Personalized Daily Routine Planner
    await navigateTo(page, "/daily-plan");
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "05_daily_planner.png"),
      fullPage: false,
    });

    // 06: Indoor Air Assistant & CADR Calculator
    await navigateTo(page, "/indoor-air");
    const lengthInput = page.getByLabel("Room length");
    if (await lengthInput.isVisible().catch(() => false)) {
      await lengthInput.fill("5.0");
      await page.getByLabel("Room width").fill("4.0");
      await page.getByLabel("Room height").fill("3.0");
      await page.waitForTimeout(500);
    }
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "06_indoor_air_cadr.png"),
      fullPage: false,
    });

    // 06b: Zero-Cost Source Control Guidance
    const guidanceTab = page.getByRole("button", { name: /guidance|source/i }).first();
    if (await guidanceTab.isVisible().catch(() => false)) {
      await guidanceTab.click();
      await page.waitForTimeout(600);
    }
    await applyCleanStyles(page);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "06b_indoor_guidance.png"),
      fullPage: false,
    });

    // 07: Gemini AI Environmental Advisor
    await navigateTo(page, "/ai-advisor");
    const suggestionBtn = page.locator("button:has-text('morning walk')").first();
    if (await suggestionBtn.isVisible().catch(() => false)) {
      await suggestionBtn.click();
      await page.waitForTimeout(4000);
    } else {
      const inputField = page.getByPlaceholder(/ask/i).first();
      if (await inputField.isVisible().catch(() => false)) {
        await inputField.fill("What outdoor precautions should my family take during winter smog?");
        const sendBtn = page.getByRole("button", { name: "Send" });
        if (await sendBtn.isVisible().catch(() => false)) {
          await sendBtn.click();
          await page.waitForTimeout(4000);
        }
      }
    }
    await applyCleanStyles(page);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "07_gemini_ai_advisor.png"),
      fullPage: false,
    });

    // 08: Exposure & Transport Impact Simulator
    await navigateTo(page, "/commute-impact");
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "08_commute_impact_simulator.png"),
      fullPage: false,
    });

    // 09: Community Air Quality Dashboard
    await navigateTo(page, "/community");
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "09_community_dashboard.png"),
      fullPage: false,
    });

    // 09b: Zero-PII Pollution Reporting Modal
    const reportBtn = page.getByRole("button", { name: "Report Pollution" }).first();
    if (await reportBtn.isVisible().catch(() => false)) {
      await reportBtn.click();
      await page.waitForTimeout(800);
      await applyCleanStyles(page);
      await page.screenshot({
        path: path.join(OUTPUT_DIR, "09b_pollution_reporting.png"),
        fullPage: false,
      });
      // Close modal
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
    }

    // 10: Smart Notifications Inbox & Quiet Hours
    await navigateTo(page, "/notifications");
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "10_smart_notifications.png"),
      fullPage: false,
    });

    // 10b: Weekly Environmental Report
    const weeklyTab = page.getByRole("button", { name: "Weekly Digest" }).first();
    if (await weeklyTab.isVisible().catch(() => false)) {
      await weeklyTab.click();
      await page.waitForTimeout(800);
      const genBtn = page.getByRole("button", { name: "Generate" }).first();
      if (await genBtn.isVisible().catch(() => false)) {
        await genBtn.click();
        await page.waitForTimeout(2000);
      }
    }
    await applyCleanStyles(page);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "10b_weekly_report.png"),
      fullPage: false,
    });

    // 11: Language Switching (English Interface)
    await navigateTo(page, "/overview");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "11_language_switching_en.png"),
      fullPage: false,
    });

    // 11b: Language Switching (Hindi Interface)
    const hiBtn = page.getByRole("button", { name: "हिन्दी" }).first();
    if (await hiBtn.isVisible().catch(() => false)) {
      await hiBtn.click();
      await page.waitForTimeout(1000);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1500);
    }
    await applyCleanStyles(page);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "11b_language_switching_hi.png"),
      fullPage: false,
    });

    // 12: Privacy Settings & Accessibility (DPDP Act)
    await navigateTo(page, "/settings");
    const enBtn = page.getByRole("button", { name: "English" }).first();
    if (await enBtn.isVisible().catch(() => false)) {
      await enBtn.click();
      await page.waitForTimeout(800);
    }
    await applyCleanStyles(page);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "12_privacy_and_settings.png"),
      fullPage: false,
    });

    // 13: Holistic Household Overview Dashboard
    await navigateTo(page, "/overview");
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, "13_overview_dashboard.png"),
      fullPage: false,
    });
  });
});
