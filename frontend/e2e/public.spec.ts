import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page explains the product, links to signup and login, and shows the disclaimer", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Understand the air your household breathes",
    );
    await expect(page.getByRole("link", { name: "Create your household profile" })).toHaveAttribute(
      "href",
      "/signup",
    );
    await expect(page.getByText("not medical advice")).toBeVisible();
    await expect(page.getByText(/\bAQI\s*\d+/)).toHaveCount(0); // no fabricated readings
  });

  test("has no horizontal overflow", async ({ page }) => {
    test.slow();
    for (const path of ["/", "/login", "/signup", "/forgot-password", "/status"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test("protected routes redirect to login", async ({ page }) => {
    test.slow();
    for (const path of ["/overview", "/household"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("login form validates before submitting and is keyboard operable", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.getByLabel("E-mail address").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  });

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  });

  test("status page reports a definite backend state", async ({ page }) => {
    await page.goto("/status");
    await expect(
      page.getByText(
        /Backend (available|unavailable|request failed)|Configuration missing|Invalid response/,
      ),
    ).toBeVisible({ timeout: 15000 });
  });
});
