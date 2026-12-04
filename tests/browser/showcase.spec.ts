import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("dashboard renders and table sorting remains semantic", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Business dashboard" })).toBeVisible();
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  await page.getByRole("columnheader", { name: "Customer" }).click();
  await expect(table.locator("tbody tr").first()).toContainText("Aster Works");
  await page.getByRole("columnheader", { name: "Customer" }).click();
  await expect(table.locator("tbody tr").first()).toContainText("Evergreen Transit");
});

test("gallery tabs support keyboard navigation", async ({ page }) => {
  await page.goto("/Home/Gallery");
  const preview = page.getByRole("tab", { name: "Preview" });
  await preview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "HTML" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "HTML" })).toBeVisible();
});

test("gallery has no serious automated accessibility findings", async ({ page }) => {
  await page.goto("/Home/Gallery");
  for (const theme of ["light", "dark"]) {
    await page.locator("html").evaluate((element, value) => (element as HTMLElement).dataset.theme = value, theme);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(
      results.violations.filter(item => ["serious", "critical"].includes(item.impact ?? "")),
      `${theme} theme`
    ).toEqual([]);
  }
});

test("representative gallery layout is visually stable", async ({ page }, testInfo) => {
  test.skip(process.platform !== "win32", "Visual baselines are captured on Windows Chromium.");
  await page.goto("/Home/Gallery");
  if (testInfo.project.name === "chromium") await page.locator("html").evaluate(element => (element as HTMLElement).dataset.theme = "dark");
  await expect(page).toHaveScreenshot(`gallery-${testInfo.project.name}.png`, { fullPage: true, animations: "disabled" });
});
