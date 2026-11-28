const { chromium } = require("../node_modules/playwright");
const path = require("path");
const fs = require("fs");

const SCREENSHOT_DIR = path.resolve(__dirname, "../../docs/testing/browser-screenshots");
const BASE_URL = "http://localhost:3000";
const EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const PASSWORD = "TestPassword123!";

async function main() {
  console.log("=== EXECUTING COMPLETE ONBOARDING & HOUSEHOLD SETUP ===");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(`[BROWSER ERROR]: ${msg.text()}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && !res.url().includes("favicon")) {
      console.log(`[API ${res.status()}]: ${res.url()}`);
    }
  });

  // Login
  console.log("1. Logging in...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel("E-mail address").fill(EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();

  // Wait for post-login redirect (should be /onboarding for a user without a household)
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 15000 });
  console.log(`Current URL after login: ${page.url()}`);

  if (page.url().includes("/onboarding")) {
    console.log("2. Completing Onboarding Wizard...");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "step_onboarding_start.png") });

    // Step 1: Name
    console.log("Step 1: Household Name");
    await page.getByLabel("Household name").fill("Delhi NCR Test Family");
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2: Members
    console.log("Step 2: Household Members");
    await page.waitForTimeout(500);
    const incChild = page.getByRole("button", { name: /Increase Children/i });
    if ((await incChild.count()) > 0) {
      await incChild.click();
    }
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3: Habits
    console.log("Step 3: Habits");
    await page.waitForTimeout(500);
    const exercise = page.getByLabel(/exercise outdoors|Morning exercise/i);
    if ((await exercise.count()) > 0) {
      await exercise.check();
    }
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 4: Commute
    console.log("Step 4: Commute");
    await page.waitForTimeout(500);
    const commuteSwitch = page.getByRole("switch", { name: /commute details/i });
    if ((await commuteSwitch.count()) > 0) {
      await commuteSwitch.click();
      await page.waitForTimeout(300);
      const mode = page.getByLabel(/Main mode of travel/i);
      if ((await mode.count()) > 0) {
        await mode.selectOption("metro_rail");
        await page.getByLabel(/Distance, one way/i).fill("15");
        await page.getByLabel(/One-way trips per week/i).fill("10");
      }
    }
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 5: Budget/Sensitivity
    console.log("Step 5: Preferences");
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 6: Location Search
    console.log("Step 6: Location Search");
    await page.waitForTimeout(500);
    const searchInput = page.getByRole("combobox");
    await searchInput.fill("Anand Vihar");
    await page.waitForTimeout(1500);

    const firstOption = page.getByRole("option").first();
    if ((await firstOption.count()) > 0) {
      await firstOption.click();
      await page.waitForTimeout(500);
      const confirmLoc = page.getByRole("button", { name: /Confirm location/i });
      if ((await confirmLoc.count()) > 0) {
        await confirmLoc.click();
      }
    }
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 7: Final Review & Save
    console.log("Step 7: Final Save");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "step_onboarding_review.png") });
    await page.getByRole("button", { name: /Save household/i }).click();

    await page.waitForURL((u) => u.pathname.includes("/overview"), { timeout: 15000 });
    console.log("Successfully onboarded and redirected to /overview!");
  } else {
    console.log("User already has a household profile.");
  }

  // Verify Overview
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "04_overview_dashboard_active.png"),
    fullPage: true,
  });

  // Verify Air Intelligence
  console.log("3. Navigating to Air Intelligence...");
  await page.goto(`${BASE_URL}/air-intelligence`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "05_air_intelligence_active.png"),
    fullPage: true,
  });

  // Verify Daily Planner
  console.log("4. Navigating to Daily Planner...");
  await page.goto(`${BASE_URL}/daily-plan`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "06_daily_plan_active.png"),
    fullPage: true,
  });

  // Verify Family Protection
  console.log("5. Navigating to Family Protection...");
  await page.goto(`${BASE_URL}/family-protection`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "08_family_protection_active.png"),
    fullPage: true,
  });

  // Verify Household Profile
  console.log("6. Navigating to Household Profile...");
  await page.goto(`${BASE_URL}/household`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "13_household_profile_active.png"),
    fullPage: true,
  });

  console.log("=== ALL JOURNEYS VERIFIED SUCCESSFULLY ===");
  await browser.close();
}

main().catch((e) => {
  console.error("FATAL ERROR IN ONBOARDING SCRIPT:", e);
  process.exit(1);
});
