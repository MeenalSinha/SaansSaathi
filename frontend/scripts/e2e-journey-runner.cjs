const { chromium } = require("../node_modules/playwright");
const path = require("path");
const fs = require("fs");

const SCREENSHOT_DIR = path.resolve(__dirname, "../../docs/testing/browser-screenshots");
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const BASE_URL = "http://localhost:3000";
const EMAIL = "qa.saansaathi.1795890942058@gmail.com";
const PASSWORD = "TestPassword123!";

async function run() {
  console.log("=== STARTING FULL END-TO-END BROWSER SUITE ===");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const networkErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push({ url: page.url(), text: msg.text() });
      console.log(`[BROWSER ERROR] [${page.url()}]: ${msg.text()}`);
    }
  });

  page.on("pageerror", (err) => {
    consoleErrors.push({ url: page.url(), text: err.message });
    console.log(`[PAGE ERROR] [${page.url()}]: ${err.message}`);
  });

  page.on("response", (res) => {
    if (res.status() >= 400 && !res.url().includes("favicon.ico")) {
      networkErrors.push({ url: res.url(), status: res.status() });
      console.log(`[NETWORK ${res.status()}] ${res.url()}`);
    }
  });

  // 1. Landing Page
  console.log("Testing 1. Landing Page...");
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01_landing_page.png"), fullPage: true });

  // 2. Status Page
  console.log("Testing 2. System Status Page...");
  await page.goto(`${BASE_URL}/status`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02_status_page.png"), fullPage: true });

  // 3. Login Page & Form Validation
  console.log("Testing 3. Login Page...");
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03_login_page.png"), fullPage: true });

  // Test empty validation
  console.log("Testing Login empty submission validation...");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03b_login_validation.png") });

  // 4. Perform Real Authentication
  console.log("Authenticating with live test user...");
  await page.getByLabel("E-mail address").fill(EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  console.log(`Navigated after login to: ${page.url()}`);

  // 5. Overview Dashboard
  console.log("Testing 5. Overview Dashboard...");
  await page.goto(`${BASE_URL}/overview`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "04_overview_dashboard.png"),
    fullPage: true,
  });

  // 6. Air Intelligence
  console.log("Testing 6. Air Intelligence...");
  await page.goto(`${BASE_URL}/air-intelligence`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "05_air_intelligence.png"),
    fullPage: true,
  });

  // 7. Daily Planner
  console.log("Testing 7. Daily Planner...");
  await page.goto(`${BASE_URL}/daily-plan`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06_daily_plan.png"), fullPage: true });

  // 8. Indoor Air Assistant
  console.log("Testing 8. Indoor Air Assistant...");
  await page.goto(`${BASE_URL}/indoor-air`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "07_indoor_air.png"), fullPage: true });

  // 9. Family Protection
  console.log("Testing 9. Family Protection...");
  await page.goto(`${BASE_URL}/family-protection`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "08_family_protection.png"),
    fullPage: true,
  });

  // 10. AI Advisor (Gemini)
  console.log("Testing 10. Gemini AI Advisor...");
  await page.goto(`${BASE_URL}/ai-advisor`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "09_ai_advisor.png"), fullPage: true });

  // 11. Commute & Impact Simulator
  console.log("Testing 11. Commute & Impact Simulator...");
  await page.goto(`${BASE_URL}/commute-impact`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "10_commute_impact.png"),
    fullPage: true,
  });

  // 12. Community Dashboard
  console.log("Testing 12. Community Dashboard...");
  await page.goto(`${BASE_URL}/community`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "11_community.png"), fullPage: true });

  // 13. Notifications
  console.log("Testing 13. Notifications...");
  await page.goto(`${BASE_URL}/notifications`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "12_notifications.png"),
    fullPage: true,
  });

  // 14. Household Profile & Settings
  console.log("Testing 14. Household Settings & Profile...");
  await page.goto(`${BASE_URL}/household`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "13_household_profile.png"),
    fullPage: true,
  });

  await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "14_settings.png"), fullPage: true });

  // 15. Responsive Viewport Testing (Mobile: 360x740)
  console.log("Testing 15. Mobile Viewport (360x740)...");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${BASE_URL}/overview`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "15_mobile_overview_360.png") });

  await page.goto(`${BASE_URL}/air-intelligence`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "16_mobile_air_intel_360.png") });

  // 16. Tablet Viewport (768x1024)
  console.log("Testing 16. Tablet Viewport (768x1024)...");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(`${BASE_URL}/overview`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "17_tablet_overview_768.png") });

  await browser.close();

  const report = {
    testedAt: new Date().toISOString(),
    pagesTested: 14,
    screenshotsCaptured: 18,
    consoleErrors,
    networkErrors,
  };

  fs.writeFileSync(
    path.join(SCREENSHOT_DIR, "runner-results.json"),
    JSON.stringify(report, null, 2),
    "utf-8",
  );

  console.log("\n=== TEST RUN COMPLETE ===");
  console.log(`Screenshots saved to: ${SCREENSHOT_DIR}`);
  console.log(`Console Errors: ${consoleErrors.length}`);
  console.log(`Network Errors: ${networkErrors.length}`);
}

run().catch((err) => {
  console.error("FATAL RUNNER ERROR:", err);
  process.exit(1);
});
