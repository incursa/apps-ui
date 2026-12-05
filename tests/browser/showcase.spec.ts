import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("dashboard search, sorting and pagination work without JavaScript", async ({ browser, baseURL, isMobile }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: isMobile ? { width: 412, height: 840 } : undefined });
  const page = await context.newPage();
  try {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Business dashboard" })).toBeVisible();
  const table = page.getByRole("table", { name: "Customers" });
  await expect(table.locator("tbody tr").first()).toContainText("Aster Works");
  await table.getByRole("link", { name: "Customer", exact: true }).click();
  await expect(table.locator("tbody tr").first()).toContainText("Evergreen Transit");
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of", { exact: false })).toBeVisible();
  await page.getByRole("searchbox", { name: "Name or email" }).fill("Aster");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(table.getByRole("link", { name: "Aster Works" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Name or email" }).fill("no-such-customer");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("No customers match your search.")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("Razor creates and edits a customer, and preserves the stored value on validation failure", async ({ page, request }, testInfo) => {
  const suffix = testInfo.project.name;
  const name = `Canary Razor ${suffix}`;
  const email = `razor-${suffix}@example.test`;
  await page.goto("/");
  await page.getByRole("link", { name: "New customer" }).click();
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Email").fill("ops@aster.example");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByText("A customer already uses that email.")).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Customer saved.")).toBeVisible();

  await page.getByLabel("Status").selectOption("Paused");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByText("Customer saved.")).toBeVisible();
  const saved = await request.get(`/api/customers?q=${encodeURIComponent(email)}`);
  expect((await saved.json()).items).toMatchObject([{ name, email, status: "Paused" }]);
});

test("dashboard displays invoices and saves a task status", async ({ page }, testInfo) => {
  const first = testInfo.project.name === "chromium";
  const project = first ? "Field Operations Portal" : "Invoice Modernization";
  const task = first ? "Validate mobile navigation" : "Review exception workflow";
  await page.goto("/");
  await expect(page.getByRole("table", { name: "Invoices" }).getByText("INV-1001")).toBeVisible();
  const panel = page.locator("details").filter({ hasText: project });
  await panel.locator("summary").click();
  await panel.getByRole("combobox", { name: `Status for ${task}` }).selectOption("Done");
  await panel.getByRole("button", { name: "Update task" }).click();
  await expect(page.getByText("Task updated.")).toBeVisible();
  await panel.locator("summary").click();
  await expect(panel.getByRole("combobox", { name: `Status for ${task}` })).toHaveValue("Done");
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
