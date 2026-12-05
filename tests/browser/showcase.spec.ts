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

test("gallery combobox, menu, and tooltip support keyboard and pointer interaction", async ({ page }) => {
  await page.goto("/Home/Gallery");

  const combobox = page.getByRole("combobox", { name: "Combobox Web Component" });
  await combobox.fill("we");
  await combobox.press("ArrowDown");
  await combobox.press("Enter");
  await expect(combobox).toHaveValue("West");
  await expect(combobox).toHaveAttribute("aria-expanded", "false");

  const menuButton = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");
  await expect(menu).toBeHidden();
  await menuButton.press("ArrowDown");
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  await page.getByRole("menuitem", { name: "Edit record" }).click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeHidden();

  await page.getByRole("button", { name: "Component help" }).hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
});

test("ordinary HTML declarative button upgrades to a native form control", async ({ page }) => {
  await page.goto("/Home/Gallery");
  await page.evaluate(() => {
    const host = document.createElement("apps-button");
    host.id = "ordinary-html-button";
    host.setAttribute("type", "submit");
    host.setAttribute("variant", "secondary");
    host.textContent = "Ordinary HTML save";
    document.body.append(host);
  });
  const host = page.locator("#ordinary-html-button");
  const button = host.getByRole("button", { name: "Ordinary HTML save" });
  await expect(button).toHaveAttribute("type", "submit");
  await expect(button).toHaveClass(/apps-btn/);
  await expect(button).toHaveAttribute("data-variant", "secondary");
});

test("tag input participates in forms and expandable rows preserve table semantics", async ({ page }) => {
  await page.goto("/Home/Gallery");
  const tagInput = page.getByRole("textbox", { name: "Tag input Web Component" });
  await tagInput.fill("Razor");
  await tagInput.press("Enter");
  await expect(page.locator("apps-tag-input").getByText("Razor", { exact: true })).toBeVisible();
  await expect(page.locator('apps-tag-input input[type="hidden"][name="Skills"]')).toHaveValue("Razor");
  await page.getByRole("button", { name: "Remove Razor" }).click();
  await expect(page.locator('apps-tag-input input[type="hidden"]')).toHaveCount(0);

  const toggle = page.getByRole("button", { name: "Toggle Aster Works details" });
  const detail = page.getByText("Field Operations Portal · 18 of 24 tasks complete");
  await expect(detail).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(detail).toBeVisible();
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
