import { expect, test } from "@playwright/test";

// Full journey against a REAL Supabase project, backend and geocoding provider.
// Enable with E2E_AUTH=1 and provide E2E_TEST_EMAIL_DOMAIN (a domain whose mailbox you control, or a
// Supabase project with e-mail confirmation disabled). See e2e/README.md.
test.skip(process.env.E2E_AUTH !== "1", "Requires live Supabase credentials (E2E_AUTH=1)");

test("signup, onboarding, edit, logout, login and persistence", async ({ page }) => {
  const email = `e2e+${Date.now()}@${process.env.E2E_TEST_EMAIL_DOMAIN ?? "example.test"}`;
  const password = process.env.E2E_TEST_PASSWORD ?? `Pw-${Date.now()}-aA1`;

  await page.goto("/");
  await page.getByRole("link", { name: "Create your household profile" }).click();
  await page.getByLabel("E-mail address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);

  await page.getByLabel("Household name").fill("E2E Home");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Increase Children" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Morning exercise outdoors").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("switch", { name: /add commute details/ }).click();
  await page.getByLabel("Main mode of travel").selectOption("metro_rail");
  await page.getByLabel("Distance, one way (km)").fill("12");
  await page.getByLabel("One-way trips per week").fill("10");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("combobox").fill("Noida");
  await page.getByRole("option").first().click();
  await page.getByRole("button", { name: "Confirm location" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Save household" }).click();

  await expect(page).toHaveURL(/\/overview/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E Home");
  await expect(page.getByText(/not yet been enabled|not been enabled/).first()).toBeVisible();

  await page.goto("/household");
  await page.getByLabel("Household name").fill("E2E Home Renamed");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Household profile saved.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("E-mail address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/overview/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E Home Renamed");
});
