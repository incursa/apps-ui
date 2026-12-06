import { test, expect, type APIRequestContext } from "@playwright/test";

type RpcMessage = { jsonrpc: "2.0"; id?: number | string; method?: string; params?: Record<string, unknown> };
type RpcResponse = { id?: RpcMessage["id"]; result?: Record<string, unknown>; error?: { message: string } };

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

test("embedded customer controls call the real tools and refresh through a sandboxed iframe", async ({ page, request }, testInfo) => {
  const initialization = await rpc(request, {
    id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "showcase-test", version: "1" } }
  });
  expect(initialization.result).toBeDefined();
  await rpc(request, { method: "notifications/initialized" });
  const resource = await rpc(request, { id: 2, method: "resources/read", params: { uri: "ui://incursa-apps-ui/dashboard" } });
  const html = (resource.result?.contents as { text: string }[] | undefined)?.[0].text;
  expect(html).toContain("Synthetic business dashboard");
  const browserErrors: string[] = [];
  page.on("pageerror", error => browserErrors.push(error.message));
  await page.exposeFunction("proxyShowcaseTool", (message: RpcMessage) =>
    rpc(request, { id: message.id, method: message.method, params: message.params }));
  await page.setContent("<iframe title='MCP dashboard' sandbox='allow-scripts allow-forms' style='width:100%;height:85vh'></iframe>");
  await page.evaluate(resourceHtml => {
    const frame = document.querySelector("iframe")!;
    const host = window as Window & { proxyShowcaseTool(message: RpcMessage): Promise<RpcResponse> };
    window.addEventListener("message", async ({ source, data }) => {
      if (source !== frame.contentWindow || data?.id == null) return;
      let reply: RpcResponse;
      if (data.method === "ui/initialize") {
        reply = { id: data.id, result: {
          protocolVersion: data.params.protocolVersion,
          hostInfo: { name: "Local test host", version: "1" },
          hostCapabilities: { serverTools: {} }, hostContext: { theme: "dark" }
        } };
      } else if (data.method === "tools/call") {
        reply = await host.proxyShowcaseTool(data);
      } else {
        return;
      }
      frame.contentWindow?.postMessage({ jsonrpc: "2.0", ...reply }, "*");
    });
    frame.srcdoc = resourceHtml!;
  }, html);

  const ui = page.frameLocator("iframe");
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
  await ui.getByLabel("Email", { exact: true }).fill("ops@aster.example");
  await ui.getByRole("button", { name: "Save customer" }).click();
  await expect(ui.getByRole("alert")).toContainText("A customer already uses that email.");
  await ui.getByLabel("Email", { exact: true }).fill(email);
  await ui.getByRole("button", { name: "Save customer" }).click();
  await expect(ui.getByRole("status")).toContainText("Customer saved. Results refreshed.");
  await expect(ui.getByRole("row").filter({ hasText: name })).toBeVisible();
  const search = ui.getByRole("searchbox", { name: "Name or email" });
  await search.fill(email);
  await ui.getByRole("button", { name: "Search" }).click();
  await ui.getByRole("button", { name: `Edit ${name}` }).click();
  await ui.getByLabel("Name", { exact: true }).fill(`${name} updated`);
  await ui.getByRole("button", { name: "Save customer" }).click();
  await expect(ui.getByRole("status")).toContainText("Customer saved. Results refreshed.");
  await expect(ui.getByRole("row").filter({ hasText: `${name} updated` })).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test("embedded gallery includes the calendar, Markdown, and image without linked assets", async ({ page, request }) => {
  const resource = await rpc(request, { id: 3, method: "resources/read", params: { uri: "ui://incursa-apps-ui/gallery" } });
  const html = (resource.result?.contents as { text: string }[] | undefined)?.[0].text;
  expect(html).toContain("data:image/jpeg;base64,");
  expect(html).not.toMatch(/<(?:link|script)\b[^>]*(?:src|href)=/);
  await page.setContent("<iframe title='MCP gallery' sandbox='allow-scripts allow-forms' style='width:100%;height:85vh'></iframe>");
  await page.locator("iframe").evaluate((frame: HTMLIFrameElement, resourceHtml) => { frame.srcdoc = resourceHtml!; }, html);
  const ui = page.frameLocator("iframe");
  await expect(ui.getByRole("heading", { name: "Release notes" })).toBeVisible();
  await expect(ui.getByRole("img", { name: /James Madison Memorial Building/ })).toBeVisible();
  await ui.getByRole("button", { name: "Choose reporting dates" }).click();
  await expect(ui.getByRole("grid", { name: "June 2026" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(ui.getByRole("grid")).toBeHidden();
});
