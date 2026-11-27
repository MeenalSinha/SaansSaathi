import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("accessibility (axe and keyboard navigation)", () => {
  for (const path of ["/", "/login", "/signup", "/forgot-password", "/status"]) {
    test(`axe scan passes on ${path}`, async ({ page }) => {
      await page.goto(path);
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  test("keyboard navigation through login form", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail address").focus();
    await expect(page.getByLabel("E-mail address")).toBeFocused();

    // Tab to password input
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();

    // Tab to toggle password visibility button
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();

    // Tab to forgot password link
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Forgot your password?" })).toBeFocused();

    // Tab to submit button
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Log in" })).toBeFocused();
  });

  test("keyboard navigation through signup form", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("E-mail address").focus();
    await expect(page.getByLabel("E-mail address")).toBeFocused();

    // Tab to password input
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();

    // Tab to toggle password visibility button
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Show password" }).first()).toBeFocused();

    // Tab to confirm password input
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Confirm password")).toBeFocused();

    // Tab to toggle confirm password visibility button
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Show password" }).nth(1)).toBeFocused();

    // Tab to submit button
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Create account" })).toBeFocused();
  });
});
