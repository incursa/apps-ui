/*
 * Copyright (c) Incursa
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the branded home link stays readable across themes and the site icons resolve", async ({ page }) => {
  await page.goto("/Home/Gallery");
  const home = page.getByRole("link", { name: "Incursa Apps UI", exact: true });
  await expect(home).toBeVisible();
  for (const variant of ["primary", "white"]) {
    if (variant === "white") await page.getByRole("button", { name: "Theme", exact: true }).click();
    const logo = home.locator("img:visible");
    await expect(logo).toHaveCount(1);
    await expect(logo).toHaveAttribute("src", `/brand/incursa-${variant}.svg`);
    await expect.poll(() => logo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  const icons = await page.locator('link[rel$="icon"]').evaluateAll(links =>
    links.map(link => (link as HTMLLinkElement).href));
  expect(icons).toHaveLength(5);
  for (const url of icons) {
    const response = await page.request.get(url);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toMatch(/^image\//);
  }
  await home.click();
  await expect(page.getByRole("heading", { name: "Business dashboard" })).toBeVisible();
});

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
    const trigger = page.getByRole("button", { name: "Choose reporting dates" });
    for (const state of ["resting", "calendar open"]) {
      if (state === "calendar open") await trigger.click();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(
        results.violations.filter(item => ["serious", "critical"].includes(item.impact ?? "")),
        `${theme} theme, ${state}`
      ).toEqual([]);
    }
    await page.keyboard.press("Escape");
  }
});

test("date range selects via keyboard and keeps native form validation and values", async ({ page }) => {
  await page.goto("/Home/Gallery#rich-components");
  const start = page.getByLabel("Start date", { exact: true });
  const end = page.getByLabel("End date", { exact: true });
  const opening = page.getByRole("button", { name: "Choose reporting dates" });
  await end.fill("2026-06-07");
  await expect(end).toHaveJSProperty("validationMessage", "End date must be on or after the start date.");
  await expect(end).toHaveAccessibleDescription("End date must be on or after the start date.");

  await opening.press("Enter");
  const calendar = page.getByRole("dialog", { name: "Choose reporting dates" });
  const first = calendar.getByRole("button", { name: "Monday, June 8, 2026" });
  await expect(first).toBeFocused();
  expect(await calendar.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
  })).toBe(true);
  await first.press("ArrowRight");
  await expect(calendar.getByRole("button", { name: "Tuesday, June 9, 2026" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(calendar.getByText("Select the other date.")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");

  await expect(calendar).toBeHidden();
  await expect(opening).toBeFocused();
  await expect(start).toHaveValue("2026-06-09");
  await expect(end).toHaveValue("2026-06-16");
  await expect(end).toHaveJSProperty("validationMessage", "");
  await expect(page.locator("[data-apps-range-error]")).toBeHidden();
  await opening.click();
  await calendar.getByRole("button", { name: "Next month" }).click();
  await expect(calendar.getByRole("grid")).toHaveAccessibleName("July 2026");
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
});

test("popovers dismiss with Escape and transitions honor reduced motion", async ({ page }) => {
  await page.goto("/Home/Gallery#rich-components");
  const trigger = page.getByRole("button", { name: "Report details" });
  const popover = page.locator("#gallery-popover");
  await trigger.hover();
  await expect(trigger).toHaveCSS("background-color", "rgb(249, 249, 249)");
  await trigger.press("Enter");
  await expect(popover).toBeVisible();
  await expect(popover.getByText("Billing report")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(popover.getByRole("button", { name: "Close details" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.emulateMedia({ reducedMotion: "reduce" });
  const motion = page.locator("#gallery-motion");
  await page.getByRole("button", { name: "Preview slide" }).click();
  await expect(motion).toBeVisible();
  await expect(motion).toHaveCSS("transition-duration", "0s");
  await page.getByRole("heading", { name: "Popovers, dates, and rich content" }).click();
  await expect(motion).toBeHidden();
});

test("gallery renders rich content, keeps Markdown source safe, and copies code", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/Home/Gallery#rich-components");
  const sample = page.locator("apps-markdown");
  await expect(sample.getByRole("heading", { name: "Release notes" })).toBeVisible();
  await expect(sample.getByRole("listitem")).toHaveCount(2);
  const photo = page.getByRole("img", { name: /James Madison Memorial Building/ });
  await expect.poll(() => photo.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("img", { name: "Calendar", exact: true })).toBeVisible();

  await sample.evaluate((element) => {
    (element as HTMLElement & { source: string }).source = "**Safe example**\n\n<em>literal HTML</em>\n\n![Image description](https://example.test/photo.jpg)\n\n[Link](unrecognized:address)";
  });
  await expect(sample.locator("strong")).toHaveText("Safe example");
  await expect(sample.locator("em, img, a[href]")).toHaveCount(0);
  await expect(sample).toContainText("<em>literal HTML</em>");
  await expect(sample).toContainText("Image description");

  await page.getByRole("button", { name: "Copy code" }).click();
  await expect(page.locator("apps-code-block").getByRole("status")).toHaveText("Code copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('from: "2026-06-08"');
});

test("representative gallery layout is visually stable", async ({ page }, testInfo) => {
  test.skip(process.platform !== "win32", "Visual baselines are captured on Windows Chromium.");
  await page.goto("/Home/Gallery");
  if (testInfo.project.name === "chromium") await page.locator("html").evaluate(element => (element as HTMLElement).dataset.theme = "dark");
  await expect(page).toHaveScreenshot(`gallery-${testInfo.project.name}.png`, { fullPage: true, animations: "disabled" });
});

test("native submitters forward validation, labels and per-button overrides", async ({ page }) => {
  await page.goto("/");
  await page.locator("body").evaluate((body, html) => { body.innerHTML = html; }, `<span id="action">Send draft</span><form id="post" action="/default" method="post">
    <input required><apps-button type="submit">Default</apps-button></form>
    <apps-button id="alt" form="post" type="submit" formaction="/draft" formmethod="get"
      formenctype="text/plain" formtarget="_blank" formnovalidate aria-labelledby="action">Save</apps-button>`);
  await page.evaluate(() => document.querySelector("form")!.addEventListener("submit", event => {
    event.preventDefault();
    const button = event.submitter as HTMLButtonElement;
    document.body.dataset.result = [button.getAttribute("formaction") ?? button.form!.getAttribute("action"),
      button.getAttribute("formmethod") ?? button.form!.method].join(" ");
  }));
  const alt = page.locator("#alt button");
  await expect(alt).toHaveAccessibleName("Send draft");
  await expect(alt).toHaveAttribute("formtarget", "_blank");
  await expect(alt).toHaveAttribute("formenctype", "text/plain");
  await page.getByRole("button", { name: "Default" }).click();
  await expect(page.locator("body")).not.toHaveAttribute("data-result");
  await alt.click();
  await expect(page.locator("body")).toHaveAttribute("data-result", "/draft get");
  await page.locator("#alt").evaluate(host => {
    host.setAttribute("formaction", "/revised");
    host.setAttribute("formmethod", "post");
    host.setAttribute("formenctype", "multipart/form-data");
    host.setAttribute("formtarget", "_self");
    host.setAttribute("disabled", "");
    host.click();
  });
  await expect(alt).toBeDisabled();
  await expect(page.locator("body")).toHaveAttribute("data-result", "/draft get");
  await page.locator("#alt").evaluate(host => host.removeAttribute("disabled"));
  await expect(alt).toHaveAttribute("formenctype", "multipart/form-data");
  await expect(alt).toHaveAttribute("formtarget", "_self");
  await alt.click();
  await expect(page.locator("body")).toHaveAttribute("data-result", "/revised post");
  await page.locator("#alt").evaluate(host => {
    for (const name of ["formaction", "formmethod", "formenctype", "formtarget", "formnovalidate", "aria-labelledby"]) host.removeAttribute(name);
  });
  for (const name of ["formaction", "formmethod", "formenctype", "formtarget", "formnovalidate", "aria-labelledby"]) {
    await expect(alt).not.toHaveAttribute(name);
  }
  await expect(alt).toHaveAccessibleName("Save");
  await alt.click();
  await expect(page.locator("body")).toHaveAttribute("data-result", "/revised post");
  await page.locator("input").fill("ready");
  await alt.click();
  await expect(page.locator("body")).toHaveAttribute("data-result", "/default post");
});

test("menu and tooltip relationships survive trigger edits", async ({ page }) => {
  await page.goto("/");
  await page.locator("body").evaluate(body => {
    body.innerHTML = `<span id="hint">Hint</span><span id="alt-hint">Another hint</span><apps-tooltip id="tip" for="trigger">More</apps-tooltip>
      <apps-menu><apps-button id="trigger" aria-describedby="hint" data-apps-menu-trigger>Open</apps-button>
      <div role="menu" id="actions"><button role="menuitem">Item</button></div></apps-menu>`;
  });
  const trigger = page.locator("#trigger button");
  await expect(trigger).toHaveAttribute("aria-controls", "actions");
  await page.locator("#trigger").evaluate(host => {
    host.setAttribute("disabled", "");
    host.removeAttribute("disabled");
  });
  await trigger.press("ArrowDown");
  await page.locator("#trigger").evaluate(host => host.setAttribute("variant", "ghost"));
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  await expect(trigger).toHaveAttribute("aria-controls", "actions");
  await expect(trigger).toHaveAttribute("aria-describedby", "hint tip");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.locator("#trigger").evaluate(host => host.setAttribute("aria-describedby", "alt-hint"));
  await expect(trigger).toHaveAccessibleDescription(/Another hint/);
  expect((await trigger.getAttribute("aria-describedby"))?.split(" ").sort()).toEqual(["alt-hint", "tip"]);
  await page.locator("#tip").evaluate(tip => tip.remove());
  await expect(trigger).toHaveAttribute("aria-describedby", "alt-hint");
});

test("editing a combobox clears stale selection and active descendants", async ({ page }) => {
  await page.goto("/");
  await page.locator("body").evaluate(body => {
    body.innerHTML = `<apps-combobox><input><div role="listbox">
      <div role="option" id="a">Alpha</div><div role="option" id="b">Beta</div>
      <div role="option" id="c">Gamma</div></div></apps-combobox>`;
    body.addEventListener("apps-combobox-change", e => body.dataset.values = (body.dataset.values ?? "") + e.detail.value);
  });
  const input = page.getByRole("combobox");
  await input.press("ArrowUp");
  await expect(input).toHaveAttribute("aria-activedescendant", "c");
  await input.press("Enter");
  await expect(input).toHaveValue("Gamma");
  await input.fill("beta");
  await expect(input).not.toHaveAttribute("data-value");
  await expect(page.locator('[aria-selected=true]')).toHaveCount(0);
  await input.press("ArrowDown");
  await input.fill("nothing");
  await expect(input).not.toHaveAttribute("aria-activedescendant");
  await input.press("Escape");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.fill("be");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-values", "GammaBeta");
});
