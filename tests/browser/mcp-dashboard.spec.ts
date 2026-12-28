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

import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import type {
  McpUiHostCapabilities, McpUiHostContext, McpUiHostContextChangedNotification, McpUiStyles, McpUiToolResultNotification
} from "@modelcontextprotocol/ext-apps";

type RpcMessage = { jsonrpc: "2.0"; id?: number | string; method?: string; params?: Record<string, unknown> };
type RpcResponse = { id?: RpcMessage["id"]; result?: Record<string, unknown>; error?: { code: number; message: string } };
type TestHostContext = Pick<McpUiHostContext, "theme" | "displayMode" | "availableDisplayModes"> & {
  styles?: { variables?: Partial<McpUiStyles>; css?: { fonts: string } };
};
type HostNotification =
  | { method: McpUiHostContextChangedNotification["method"]; params: TestHostContext }
  | { method: McpUiToolResultNotification["method"]; params: { content: { type: "text"; text: string }[] } };

declare global {
  interface Window {
    dashboardHost: {
      requests: RpcMessage[];
      nextReplies: Record<string, RpcResponse>;
      notify: (notification: HostNotification) => void;
    };
    proxyShowcaseTool: (message: RpcMessage) => Promise<RpcResponse>;
  }
}

async function rpc(request: APIRequestContext, message: Omit<RpcMessage, "jsonrpc">): Promise<RpcResponse> {
  const response = await request.post("/mcp", {
    headers: { Accept: "application/json, text/event-stream" },
    data: { jsonrpc: "2.0", ...message }
  });
  expect(response.ok()).toBeTruthy();
  if (!("id" in message)) return {};
  if (response.headers()["content-type"]?.includes("text/event-stream")) {
    const json = (await response.text()).split(/\r?\n/).find(line => line.startsWith("data:"));
    if (!json) throw new Error("Missing MCP event response.");
    return JSON.parse(json.slice(5));
  }
  return response.json();
}

const dashboardCapabilities: McpUiHostCapabilities = {
  serverTools: {}, updateModelContext: { text: {} }, message: { text: {} }
};

async function mountResource(
  page: Page,
  request: APIRequestContext,
  hostCapabilities: McpUiHostCapabilities | null = dashboardCapabilities,
  hostContext: TestHostContext = { theme: "dark", displayMode: "inline", availableDisplayModes: ["inline", "fullscreen"] },
  view: "dashboard" | "gallery" = "dashboard"
) {
  const initialization = await rpc(request, {
    id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "showcase-test", version: "1" } }
  });
  expect(initialization.result).toBeDefined();
  await rpc(request, { method: "notifications/initialized" });
  const tools = await rpc(request, { id: 2, method: "tools/list" });
  for (const name of ["open_business_dashboard", "list_demo_customers", "save_demo_customer", "open_component_gallery"]) {
    const resourceUri = name === "open_component_gallery" ? "ui://incursa-apps-ui/gallery" : "ui://incursa-apps-ui/dashboard";
    expect(tools.result?.tools).toContainEqual(expect.objectContaining({
      name, _meta: expect.objectContaining({ ui: expect.objectContaining({ resourceUri }) })
    }));
  }
  const uri = `ui://incursa-apps-ui/${view}`;
  const metadata = {
    uri, mimeType: "text/html;profile=mcp-app",
    _meta: { ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } } }
  };
  const listed = await rpc(request, { id: 3, method: "resources/list" });
  expect(listed.result?.resources).toContainEqual(expect.objectContaining(metadata));
  const resource = await rpc(request, { id: 4, method: "resources/read", params: { uri } });
  expect(resource.result?.contents).toMatchObject([metadata]);
  const html = (resource.result!.contents as { text: string }[])[0].text;
  expect(html).toContain(view === "dashboard" ? "Synthetic business dashboard" : "data:image/jpeg;base64,");
  expect(html).not.toMatch(/<(?:link|script)\b[^>]*(?:src|href)=/);
  const browserErrors: string[] = [];
  page.on("pageerror", error => browserErrors.push(error.message));
  await page.exposeFunction("proxyShowcaseTool", (message: RpcMessage) =>
    rpc(request, { id: message.id, method: message.method, params: message.params }));
  if (hostCapabilities === null) await page.clock.install();
  await page.setContent("<iframe title='MCP resource' sandbox='allow-scripts' style='width:100%;height:85vh'></iframe>");
  await page.evaluate(({ resourceHtml, hostCapabilities, hostContext }) => {
    const frame = document.querySelector("iframe")!;
    const post = (message: RpcResponse | HostNotification) => frame.contentWindow?.postMessage({ jsonrpc: "2.0", ...message }, "*");
    const host: Window["dashboardHost"] = { requests: [], nextReplies: {}, notify: post };
    window.dashboardHost = host;
    window.addEventListener("message", async ({ source, data }) => {
      if (source !== frame.contentWindow || data?.id == null) return;
      host.requests.push(data);
      if (hostCapabilities === null) return;
      let reply: RpcResponse;
      if (host.nextReplies[data.method]) {
        reply = host.nextReplies[data.method];
        delete host.nextReplies[data.method];
      } else if (data.method === "ui/initialize") {
        reply = { result: {
          protocolVersion: data.params.protocolVersion,
          hostInfo: { name: "Local test host", version: "1" },
          hostCapabilities, hostContext
        } };
      } else if (data.method === "tools/call") {
        reply = await window.proxyShowcaseTool(data);
      } else if (data.method === "ui/update-model-context" || data.method === "ui/message" || data.method === "ui/open-link") {
        reply = { result: {} };
      } else if (data.method === "ui/request-display-mode") {
        reply = { result: { mode: data.params.mode } };
      } else {
        return;
      }
      post({ ...reply, id: data.id });
    });
    frame.srcdoc = resourceHtml!;
  }, { resourceHtml: html, hostCapabilities, hostContext });

  return {
    ui: page.frameLocator("iframe"),
    browserErrors,
    paramsFor: (method: string) => page.evaluate(method =>
      window.dashboardHost.requests.filter(request => request.method === method).map(request => request.params), method),
    replyOnce: (method: string, response: RpcResponse) => page.evaluate(({ method, response }) => {
      window.dashboardHost.nextReplies[method] = response;
    }, { method, response }),
    notify: (notification: HostNotification) => page.evaluate(notification => {
      window.dashboardHost.notify(notification);
    }, notification)
  };
}

function selection(name: string, id: string, status = "Active") {
  return { content: [{ type: "text", text: `Selected customer: ${name} (ID ${id}, status ${status}).` }] };
}

test("embedded customer controls call the real tools and refresh through a sandboxed iframe", async ({ page, request }, testInfo) => {
  const { ui, browserErrors, paramsFor } = await mountResource(page, request);
  await expect(page.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts");
  await expect(ui.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(ui.getByRole("row").filter({ hasText: "Aster Works" })).toBeVisible();
  for (const name of ["Search customers", "Customer fields"]) {
    const group = ui.getByRole("group", { name });
    await expect(group).toHaveCSS("border-top-width", "0px");
    await expect(group).toHaveCSS("padding-inline-start", "0px");
    await expect(group).toHaveCSS("margin-inline-start", "0px");
  }
  const email = `mcp-${testInfo.project.name}@example.test`;
  const name = `Canary MCP ${testInfo.project.name}`;
  await ui.getByLabel("Name", { exact: true }).fill(name);
  const save = ui.getByRole("button", { name: "Save customer" });
  await save.click();
  await expect(ui.getByLabel("Email", { exact: true })).toBeFocused();
  expect(await paramsFor("tools/call")).not.toContainEqual(expect.objectContaining({ name: "save_demo_customer" }));
  await ui.getByLabel("Email", { exact: true }).fill("ops@aster.example");
  await save.click();
  await expect(ui.getByRole("alert")).toContainText("A customer already uses that email.");
  await ui.getByLabel("Email", { exact: true }).fill(email);
  await ui.getByRole("button", { name: "Save customer" }).click();
  await expect(ui.getByRole("status")).toContainText("Customer saved. Results refreshed.");
  await expect(ui.getByRole("row").filter({ hasText: name })).toBeVisible();
  const search = ui.getByRole("searchbox", { name: "Name or email" });
  await search.fill(email);
  await search.press("Enter");
  await expect.poll(() => paramsFor("tools/call")).toContainEqual(expect.objectContaining({
    name: "list_demo_customers", arguments: expect.objectContaining({ query: email })
  }));
  await ui.getByRole("button", { name: `Edit ${name}` }).click();
  await ui.getByLabel("Name", { exact: true }).fill(`${name} updated`);
  await ui.getByRole("button", { name: "Save customer" }).click();
  await expect(ui.getByRole("status")).toContainText("Customer saved. Results refreshed.");
  await expect(ui.getByRole("row").filter({ hasText: `${name} updated` })).toBeVisible();
  expect(await paramsFor("ui/update-model-context")).toEqual([
    { content: [{ type: "text", text: expect.stringContaining(name) }] },
    { content: [] }
  ]);
  expect(browserErrors).toEqual([]);
});

test("the dashboard searches synthetic customers through the host bridge", async ({ page, request }) => {
  const { ui, paramsFor, browserErrors } = await mountResource(page, request);
  await expect(ui.getByRole("button", { name: "Edit Blue Peak Labs" })).toBeVisible();
  const search = ui.getByRole("searchbox", { name: "Name or email" });
  await search.fill("Aster Works");
  await search.press("Enter");
  await expect(ui.getByRole("button", { name: "Edit Blue Peak Labs" })).toHaveCount(0);
  await expect(ui.getByRole("button", { name: "Edit Aster Works" })).toBeVisible();
  expect(await paramsFor("tools/call")).toContainEqual(expect.objectContaining({
    name: "list_demo_customers", arguments: expect.objectContaining({ query: "Aster Works" })
  }));
  expect(browserErrors).toEqual([]);
});

test("invalid customer pages leave the last valid rows, editor and host selection intact", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor, replyOnce, notify } = await mountResource(page, request);
  const edit = ui.getByRole("button", { name: "Edit Aster Works" });
  await edit.click();
  const name = ui.getByLabel("Name", { exact: true });
  await expect(name).toHaveValue("Aster Works");
  const item = { Id: "C-001", Name: "Wrong customer", Email: "wrong@example.test", Status: "Active" };
  const refresh = () => notify({ method: "ui/notifications/tool-result", params: { content: [] } });
  const alert = ui.getByRole("alert");
  for (const pageData of [
    { Page: 1, PageSize: 3, Total: 2, Items: [item, { ...item, Name: "Conflicting customer" }] },
    { Page: 1, PageSize: 3, Total: 8, Items: [] },
    { Page: 2, PageSize: 3, Total: 0, Items: [] },
    { Page: 1, PageSize: 3, Total: 1, Items: [{ ...item, Id: "" }] }
  ]) {
    await replyOnce("tools/call", { result: { content: [], structuredContent: pageData } });
    await refresh();
    await expect(alert).toHaveText("The customer tool returned an unexpected result.");
    await expect(edit).toBeEnabled();
    await expect(name).toHaveValue("Aster Works");
    await expect(ui.locator("[data-customer-stale]")).toBeEmpty();
    await refresh();
    await expect(alert).toBeHidden();
  }
  expect(await paramsFor("ui/update-model-context")).toEqual([selection("Aster Works", "C-001")]);
  expect(browserErrors).toEqual([]);
});

test("selection replaces model context and Cancel edit clears it", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor } = await mountResource(page, request);
  await ui.getByRole("button", { name: "Edit Aster Works" }).click();
  await ui.getByRole("button", { name: "Edit Blue Peak Labs" }).click();
  await ui.getByRole("button", { name: "Cancel edit" }).click();
  await expect(ui.getByRole("heading", { name: "New customer" })).toBeVisible();
  await expect.poll(() => paramsFor("ui/update-model-context")).toEqual([
    selection("Aster Works", "C-001"),
    selection("Blue Peak Labs", "C-002"),
    { content: [] }
  ]);
  expect(await paramsFor("ui/initialize")).toEqual([{
    appInfo: { name: "incursa-apps-ui-showcase", version: "0.1.0" },
    appCapabilities: { availableDisplayModes: ["inline", "fullscreen"] },
    protocolVersion: expect.any(String)
  }]);
  expect(browserErrors).toEqual([]);
});

test("messages validate the draft, keep it on errors, and clear it on success", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor, replyOnce } = await mountResource(page, request);
  const draft = ui.getByRole("textbox", { name: "Message draft" });
  const send = ui.getByRole("button", { name: "Send message" });
  await draft.fill("   ");
  await send.click();
  await expect(ui.getByRole("alert")).toHaveText("Enter a message before sending.");
  expect(await paramsFor("ui/message")).toEqual([]);

  const text = "Summarize the current results.";
  await draft.fill(text);
  await replyOnce("ui/message", { error: { code: -32000, message: "Message delivery failed." } });
  await send.click();
  await expect(ui.getByRole("alert")).toContainText("Message delivery failed.");
  await expect(draft).toHaveValue(text);

  await replyOnce("ui/message", { result: { isError: true } });
  await send.click();
  await expect(ui.getByRole("alert")).toHaveText("The host did not accept the message.");
  await expect(draft).toHaveValue(text);

  await send.click();
  await expect(ui.getByRole("status")).toHaveText("Message sent.");
  await expect(draft).toHaveValue("");
  await expect(ui.getByRole("alert")).toBeHidden();
  expect(await paramsFor("ui/message")).toEqual(Array(3).fill({ role: "user", content: [{ type: "text", text }] }));
  expect(browserErrors).toEqual([]);
});

test("display controls follow the modes and theme reported by the host", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor, replyOnce, notify } = await mountResource(page, request);
  const fullscreen = ui.getByRole("button", { name: "Switch to fullscreen" });
  const inline = ui.getByRole("button", { name: "Switch to inline" });
  const mode = ui.locator("[data-display-mode]");
  await expect(mode).toHaveText("Current display mode is inline.");

  await replyOnce("ui/request-display-mode", { result: { mode: "inline" } });
  await fullscreen.click();
  await expect(fullscreen).toBeEnabled();
  await expect(mode).toHaveText("Current display mode is inline.");

  await fullscreen.click();
  await expect(mode).toHaveText("Current display mode is fullscreen.");
  await notify({
    method: "ui/notifications/host-context-changed",
    params: { theme: "light", availableDisplayModes: ["fullscreen"] }
  });
  await expect(ui.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(inline).toBeDisabled();
  await expect(inline).toHaveAccessibleDescription(/does not offer a display mode switch/);
  await notify({
    method: "ui/notifications/host-context-changed",
    params: { displayMode: "fullscreen", availableDisplayModes: ["inline", "fullscreen"] }
  });
  await inline.click();
  await expect(mode).toHaveText("Current display mode is inline.");
  await notify({ method: "ui/notifications/host-context-changed", params: { displayMode: "fullscreen" } });
  await expect(mode).toHaveText("Current display mode is fullscreen.");
  await expect(inline).toBeEnabled();
  expect(await paramsFor("ui/request-display-mode")).toEqual([
    { mode: "fullscreen" }, { mode: "fullscreen" }, { mode: "inline" }
  ]);
  expect(browserErrors).toEqual([]);
});

test("a host without optional capabilities gets explanations and disabled controls", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor } = await mountResource(page, request, {}, {});
  await expect(ui.getByRole("status")).toHaveText("This host does not support customer tools.");
  await expect(ui.getByRole("button", { name: "Search" })).toBeDisabled();
  await expect(ui.getByText("This host does not support sharing the selected customer as model context.")).toBeVisible();
  await expect(ui.getByRole("textbox", { name: "Message draft" })).toBeDisabled();
  await expect(ui.getByRole("button", { name: "Send message" })).toBeDisabled();
  await expect(ui.getByRole("group", { name: "Message composer" })).toHaveAccessibleDescription(
    "This host does not support sending text messages."
  );
  const modeToggle = ui.getByRole("button", { name: "Switch display mode" });
  await expect(modeToggle).toBeDisabled();
  await expect(modeToggle).toHaveAccessibleDescription("The host does not offer a display mode switch.");
  await expect(ui.getByRole("alert")).toBeHidden();
  for (const method of ["tools/call", "ui/update-model-context", "ui/message", "ui/request-display-mode"]) {
    expect(await paramsFor(method)).toEqual([]);
  }
  expect(browserErrors).toEqual([]);
});

test("a missing bridge leaves iframe actions disabled and the direct MCP tool usable", async ({ page, request }) => {
  const { ui, browserErrors, paramsFor } = await mountResource(page, request, null);
  await expect(ui.getByRole("heading", { name: "Synthetic business dashboard" })).toBeVisible();
  await expect.poll(() => paramsFor("ui/initialize")).toHaveLength(1);
  await page.clock.fastForward("05:00");
  await expect(ui.getByRole("status")).toHaveText("The MCP host connection could not be established.");
  for (const name of ["Search", "Save customer", "Send message", "Switch display mode"]) {
    await expect(ui.getByRole("button", { name, exact: true })).toBeDisabled();
  }
  expect(await paramsFor("tools/call")).toEqual([]);

  const direct = await rpc(request, {
    id: 4, method: "tools/call", params: { name: "list_demo_customers", arguments: { query: "Aster Works" } }
  });
  expect(direct.result?.isError).toBeFalsy();
  expect(direct.result?.structuredContent).toMatchObject({ Items: [{ Name: "Aster Works" }] });
  expect(browserErrors).toEqual([]);
});

test("host refreshes preserve dirty edits when a customer changes or leaves the results", async ({ page, request }, testInfo) => {
  const { ui, browserErrors, paramsFor, notify } = await mountResource(page, request);
  const project = testInfo.project.name;
  const email = `mcp-refresh-${project}@example.test`;
  // Keep Aster Works and Blue Peak Labs on the first ascending page and Evergreen Transit first descending.
  const name = `Canary MCP refresh ${project}`;
  const initial = await rpc(request, {
    id: 4, method: "tools/call", params: { name: "save_demo_customer", arguments: { name, email, status: "Active" } }
  });
  expect(initial.result?.isError).toBeFalsy();
  const { Id: customerId } = initial.result?.structuredContent as { Id: string };
  const search = ui.getByRole("searchbox", { name: "Name or email" });
  await search.fill(email);
  await ui.getByRole("button", { name: "Search" }).click();
  await ui.getByRole("button", { name: `Edit ${name}` }).click();
  const nameField = ui.getByLabel("Name", { exact: true });
  const stale = ui.locator("[data-customer-stale]");
  await nameField.fill("Unsaved name");

  const latestName = `${name} updated`;
  async function updateFromHost(updatedEmail: string) {
    const updated = await rpc(request, {
      id: 5, method: "tools/call",
      params: { name: "save_demo_customer", arguments: { id: customerId, name: latestName, email: updatedEmail, status: "Review" } }
    });
    expect(updated.result?.isError).toBeFalsy();
    await notify({ method: "ui/notifications/tool-result", params: { content: [{ type: "text", text: "Customer saved." }] } });
  }

  await updateFromHost(email);
  await expect(stale).toContainText("This customer changed in the latest results.");
  await expect(nameField).toHaveValue("Unsaved name");
  await ui.getByRole("button", { name: "Keep editing" }).click();
  await expect(nameField).toBeFocused();
  await expect(nameField).toHaveValue("Unsaved name");
  await ui.getByRole("button", { name: "Reload latest values" }).click();
  await expect(nameField).toHaveValue(latestName);
  await expect(ui.getByLabel("Status")).toHaveValue("Review");
  await expect(stale).toBeEmpty();

  await nameField.fill("Still editing");
  await updateFromHost(`mcp-refresh-moved-${project}@example.test`);
  await expect(stale).toContainText("This customer is no longer in the results.");
  await expect(nameField).toHaveValue("Still editing");
  await expect.poll(() => paramsFor("ui/update-model-context")).toEqual([
    selection(name, customerId),
    selection(latestName, customerId, "Review"),
    { content: [] }
  ]);
  await ui.getByRole("button", { name: "Discard edits" }).click();
  await expect(ui.getByRole("heading", { name: "New customer" })).toBeVisible();
  await expect(nameField).toHaveValue("");
  expect(browserErrors).toEqual([]);
});

test("embedded gallery includes the calendar, Markdown, and image without linked assets", async ({ page, request }) => {
  const { ui } = await mountResource(page, request, {}, {}, "gallery");
  await expect(ui.getByRole("heading", { name: "Release notes" })).toBeVisible();
  await expect(ui.getByRole("img", { name: /James Madison Memorial Building/ })).toBeVisible();
  await ui.getByRole("button", { name: "Choose reporting dates" }).click();
  await expect(ui.getByRole("grid", { name: "June 2026" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(ui.getByRole("grid")).toBeHidden();
});

test("host palette and fonts update independently of theme and revert when removed", async ({ page, request }) => {
  const { ui, notify } = await mountResource(page, request, {}, {
    theme: "dark",
    styles: {
      variables: {
        "--color-background-primary": "#102030", "--color-text-primary": "#eeeeee",
        "--color-border-primary": "#6789ab", "--border-radius-xl": "19px", "--font-sans": "GallerySans, sans-serif"
      },
      css: { fonts: '@font-face { font-family: GallerySans; src: local("Arial"); }' }
    }
  }, "gallery");
  const body = ui.locator("body");
  const card = ui.getByRole("region", { name: "Core controls" });
  const fonts = () => body.evaluate(() => Array.from(document.fonts, face => face.family));
  await expect(body).toHaveCSS("background-color", "rgb(16, 32, 48)");
  await expect(body).toHaveCSS("color", "rgb(238, 238, 238)");
  await expect(body).toHaveCSS("font-family", "GallerySans, sans-serif");
  await expect(card).toHaveCSS("border-top-color", "rgb(103, 137, 171)");
  await expect(card).toHaveCSS("border-radius", "19px");
  await expect.poll(fonts).toEqual(["GallerySans"]);
  await notify({ method: "ui/notifications/host-context-changed", params: { styles: {
    variables: { "--color-background-primary": "#003344", "--font-sans": "Changed, serif" },
    css: { fonts: '@font-face { font-family: Changed; src: local("Arial"); }' }
  } } });
  await expect(body).toHaveCSS("background-color", "rgb(0, 51, 68)");
  await expect(body).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(body).toHaveCSS("font-family", "Changed, serif");
  await expect(card).toHaveCSS("border-radius", "12px");
  await expect(card).toHaveCSS("border-top-color", "rgb(57, 57, 57)");
  await expect.poll(fonts).toEqual(["Changed"]);
  await notify({ method: "ui/notifications/host-context-changed", params: { theme: "light" } });
  await expect(body).toHaveCSS("color", "rgb(13, 13, 13)");
  await expect(body).toHaveCSS("background-color", "rgb(0, 51, 68)");
  await notify({ method: "ui/notifications/host-context-changed", params: { styles: {} } });
  await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(body).toHaveCSS("font-family", /ui-sans-serif/);
  await expect.poll(fonts).toEqual([]);
});

test("gallery links request host navigation and report denial and errors", async ({ page, request }) => {
  const { ui, paramsFor, replyOnce, browserErrors } = await mountResource(page, request, { openLinks: {} }, { theme: "dark" }, "gallery");
  await expect(ui.locator("html")).toHaveAttribute("data-theme", "dark");
  const credit = ui.getByRole("link", { name: "Ajay Suresh" });
  const license = ui.getByRole("link", { name: "CC BY 2.0" });
  const status = ui.locator("[data-link-status]");
  const creditUrl = await credit.getAttribute("href");
  await credit.click();
  await expect.poll(() => paramsFor("ui/open-link")).toEqual([{ url: creditUrl }]);
  await expect(status).toBeEmpty();
  await replyOnce("ui/open-link", { result: { isError: true } });
  await license.press("Enter");
  await expect(status).toHaveText("The host declined to open the link.");
  expect(await paramsFor("ui/open-link")).toEqual([{ url: creditUrl }, { url: "https://creativecommons.org/licenses/by/2.0/" }]);
  await replyOnce("ui/open-link", { error: { code: -32603, message: "Failed" } });
  await credit.click();
  await expect(status).toHaveText("The host could not open the link.");
  await license.click();
  await expect(status).toBeEmpty();
  await expect(ui.getByRole("heading", { name: "Apps UI gallery" })).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test("gallery prevents iframe navigation when the host lacks openLinks", async ({ page, request }) => {
  const { ui, paramsFor } = await mountResource(page, request, {}, { theme: "light" }, "gallery");
  await expect(ui.locator("html")).toHaveAttribute("data-theme", "light");
  await ui.getByRole("link", { name: "CC BY 2.0" }).click();
  await expect(ui.locator("[data-link-status]")).toHaveText("Opening external links is unavailable in this host.");
  expect(await paramsFor("ui/open-link")).toEqual([]);
});
