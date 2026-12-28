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

import { App, applyHostFonts, applyHostStyleVariables, type McpUiDisplayMode, type McpUiHostContext, type McpUiStyleVariableKey } from "@modelcontextprotocol/ext-apps";
import { setAppsTheme } from "@incursa/apps-ui/theme";

type Customer = { Id: string; Name: string; Email: string; Status: string };
type CustomerPage = { Items: Customer[]; Page: number; PageSize: number; Total: number };
type ToolResult = Awaited<ReturnType<App["callServerTool"]>>;

const customerPageSize = 3;

function readPage(value: unknown, requestedPage: number): CustomerPage {
  if (typeof value !== "object" || value === null) throw new Error("The customer tool returned no data.");
  const page = value as Partial<CustomerPage>;
  const { Items, Page, PageSize, Total } = page;
  if (!Array.isArray(Items) || !Items.every(isCustomer) ||
      typeof Total !== "number" || !Number.isSafeInteger(Total) || Total < 0 ||
      PageSize !== customerPageSize ||
      Page !== Math.min(requestedPage, Math.max(1, Math.ceil(Total / PageSize))) ||
      Items.length !== Math.min(PageSize, Total - (Page - 1) * PageSize) ||
      new Set(Items.map(item => item.Id)).size !== Items.length) {
    throw new Error("The customer tool returned an unexpected result.");
  }
  return { Items, Page, PageSize, Total };
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Customer>;
  return [item.Id, item.Name, item.Email, item.Status].every(field => typeof field === "string" && field.trim() !== "");
}

function checkedResult(result: ToolResult): unknown {
  if (result.isError) {
    const message = result.content?.find(item => item.type === "text")?.text;
    throw new Error(message || "The customer tool could not complete the request.");
  }
  return result.structuredContent;
}

function bindFormAction(form: HTMLFormElement, action: () => void) {
  function activate(event: Event) {
    event.preventDefault();
    if (form.reportValidity()) action();
  }

  form.addEventListener("submit", activate);
  // A script-only iframe blocks native form submission before dispatching the submit event.
  form.querySelector('button[type="submit"]')!.addEventListener("click", activate);
}

function bindDashboard(root: HTMLElement, app: App) {
  const rows = root.querySelector<HTMLTableSectionElement>("[data-customer-rows]")!;
  const search = root.querySelector<HTMLFormElement>("[data-customer-search]")!;
  const form = root.querySelector<HTMLFormElement>("[data-customer-form]")!;
  const customerFields = [search, form].map(element => element.querySelector("fieldset")!);
  const status = root.querySelector<HTMLElement>("[data-customer-status]")!;
  const error = root.querySelector<HTMLElement>("[data-customer-error]")!;
  const empty = root.querySelector<HTMLElement>("[data-customer-empty]")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-customer-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-customer-next]")!;
  const editor = root.querySelector<HTMLElement>("[data-customer-editor]")!;
  const clear = root.querySelector<HTMLButtonElement>("[data-customer-clear]")!;
  const stale = root.querySelector<HTMLElement>("[data-customer-stale]")!;
  const reload = root.querySelector<HTMLButtonElement>("[data-customer-reload]")!;
  const keepEditing = root.querySelector<HTMLButtonElement>("[data-customer-keep-editing]")!;
  const contextUnavailable = root.querySelector<HTMLElement>("[data-model-context-unavailable]")!;
  const messageForm = root.querySelector<HTMLFormElement>("[data-message-form]")!;
  const messageFields = messageForm.querySelector("fieldset")!;
  const messageUnavailable = root.querySelector<HTMLElement>("[data-message-unavailable]")!;
  const draft = messageForm.elements.namedItem("draft") as HTMLTextAreaElement;
  const modeToggle = root.querySelector<HTMLButtonElement>("[data-display-toggle]")!;
  const modeNotice = root.querySelector<HTMLElement>("[data-display-mode]")!;
  const id = form.elements.namedItem("id") as HTMLInputElement;
  const name = form.elements.namedItem("name") as HTMLInputElement;
  const email = form.elements.namedItem("email") as HTMLInputElement;
  const formStatus = form.elements.namedItem("status") as HTMLSelectElement;
  const searchInput = search.elements.namedItem("query") as HTMLInputElement;
  let query = "";
  let currentPage = 1;
  let pageCount = 1;
  let busy = false;
  let refreshPending = false;
  let refreshError = false;
  let canUseTools = false;
  let canShareContext = false;
  let canSendMessage = false;
  let customers: Customer[] = [];
  let editing: Customer | undefined;
  let sharedContext: string | undefined = "";
  let displayMode: McpUiDisplayMode | undefined;
  let displayModeRevision = 0;

  function displayTarget() {
    return displayMode === "inline" ? "fullscreen" : displayMode ? "inline" : undefined;
  }

  function updateDisplayControls() {
    const target = displayTarget();
    const canSwitch = target && app.getHostContext()?.availableDisplayModes?.includes(target);
    modeToggle.disabled = busy || !canSwitch;
    modeToggle.textContent = target ? `Switch to ${target}` : "Switch display mode";
    const currentMode = displayMode === "pip" ? "picture-in-picture" : displayMode;
    const description = currentMode ? `Current display mode is ${currentMode}.` : "";
    const unavailable = canSwitch ? "" : "The host does not offer a display mode switch.";
    const notice = [description, unavailable].filter(Boolean).join(" ");
    if (modeNotice.textContent !== notice) modeNotice.textContent = notice;
  }

  function updateHostContext(context?: McpUiHostContext) {
    if (context?.displayMode) {
      displayMode = context.displayMode;
      displayModeRevision++;
    }
    updateDisplayControls();
  }

  function updateControls() {
    const toolsDisabled = busy || !canUseTools;
    customerFields.forEach(fieldset => { fieldset.disabled = toolsDisabled; });
    rows.querySelectorAll("button").forEach(button => { button.disabled = toolsDisabled; });
    previous.disabled = toolsDisabled || currentPage <= 1;
    next.disabled = toolsDisabled || currentPage >= pageCount;
    messageFields.disabled = busy || !canSendMessage;
    updateDisplayControls();
  }

  function showStaleNotice(message: string, latest?: Customer) {
    if (stale.textContent !== message) stale.textContent = message;
    reload.hidden = keepEditing.hidden = !message;
    reload.textContent = latest ? "Reload latest values" : "Discard edits";
  }

  function edit(customer?: Customer) {
    editing = customer;
    form.reset();
    if (customer) {
      id.value = customer.Id;
      name.value = customer.Name;
      email.value = customer.Email;
      formStatus.value = customer.Status;
    } else {
      id.value = "";
    }
    editor.textContent = customer ? `Edit ${customer.Name}` : "New customer";
    clear.hidden = !customer;
    showStaleNotice("");
  }

  function currentCustomer() {
    return customers.find(customer => customer.Id === editing?.Id);
  }

  function matchesEditor(customer: Customer) {
    return name.value === customer.Name && email.value === customer.Email && formStatus.value === customer.Status;
  }

  function reconcileEditor() {
    if (!editing) return;
    const latest = currentCustomer();
    if (latest && latest.Name === editing.Name && latest.Email === editing.Email && latest.Status === editing.Status) {
      showStaleNotice("");
    } else if (matchesEditor(editing)) {
      edit(latest);
    } else {
      showStaleNotice(latest
        ? "This customer changed in the latest results. Your edits are still in the form."
        : "This customer is no longer in the results. Your edits are still in the form.", latest);
    }
  }

  function showError(message: string, fromRefresh = false) {
    refreshError = fromRefresh;
    error.textContent = message;
    error.hidden = false;
  }

  async function syncModelContext() {
    if (!canShareContext) return;
    const customer = currentCustomer();
    const text = customer ? `Selected customer: ${customer.Name} (ID ${customer.Id}, status ${customer.Status}).` : "";
    if (text === sharedContext) return;
    sharedContext = undefined;
    try {
      await app.updateModelContext({ content: text ? [{ type: "text", text }] : [] });
      sharedContext = text;
    } catch {
      showError("The selected customer could not be synchronized with the host’s model context.");
    }
  }

  async function selectCustomer(customer?: Customer) {
    await run(undefined, async () => {
      edit(customer);
      await syncModelContext();
    });
    name.focus();
  }

  async function load(page: number, filter: string): Promise<void> {
    const result = await app.callServerTool({ name: "list_demo_customers", arguments: { query: filter, page, pageSize: customerPageSize } });
    const data = readPage(checkedResult(result), page);
    if (refreshError) {
      error.hidden = true;
      refreshError = false;
    }
    customers = data.Items;
    query = filter;
    currentPage = data.Page;
    pageCount = Math.max(1, Math.ceil(data.Total / data.PageSize));
    root.querySelector("[data-customer-page]")!.textContent = `Page ${currentPage} of ${pageCount}`;
    empty.hidden = data.Items.length > 0;
    rows.replaceChildren(...customers.map(customer => {
      const row = document.createElement("tr");
      row.insertCell().textContent = customer.Name;
      row.insertCell().textContent = customer.Email;
      const badge = document.createElement("span");
      badge.className = "apps-badge";
      badge.dataset.tone = customer.Status === "Active" ? "success" : "warning";
      badge.textContent = customer.Status;
      row.insertCell().append(badge);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "apps-btn";
      button.dataset.variant = "secondary";
      button.disabled = busy;
      button.textContent = "Edit";
      button.setAttribute("aria-label", `Edit ${customer.Name}`);
      button.addEventListener("click", () => { void selectCustomer(customer); });
      row.insertCell().append(button);
      return row;
    }));
    status.textContent = `${data.Total} matching customers.`;
    reconcileEditor();
    await syncModelContext();
  }

  async function run(message: string | undefined, operation: () => Promise<void>, clearError = true) {
    if (busy) return;
    busy = true;
    if (clearError) error.hidden = true;
    if (message) status.textContent = message;
    updateControls();
    try {
      await operation();
    } catch (cause) {
      status.textContent = "";
      showError(cause instanceof Error ? cause.message : "The request failed.", !clearError);
    } finally {
      busy = false;
      if (refreshPending) {
        refreshPending = false;
        void refresh();
      } else {
        updateControls();
      }
    }
  }

  async function refresh() {
    if (!canUseTools) return;
    if (busy) {
      refreshPending = true;
      return;
    }
    await run("Loading customers…", () => load(currentPage, query), false);
  }

  function start() {
    const capabilities = app.getHostCapabilities();
    canUseTools = Boolean(capabilities?.serverTools);
    canShareContext = Boolean(capabilities?.updateModelContext?.text);
    canSendMessage = Boolean(capabilities?.message?.text);
    contextUnavailable.hidden = canShareContext;
    messageUnavailable.hidden = canSendMessage;
    if (canSendMessage) messageFields.removeAttribute("aria-describedby");
    updateHostContext(app.getHostContext());
    updateControls();
    if (canUseTools) {
      void refresh();
    } else {
      status.textContent = "This host does not support customer tools.";
    }
  }

  bindFormAction(search, () => {
    void run("Searching…", () => load(1, searchInput.value));
  });
  previous.addEventListener("click", () => { void run("Loading customers…", () => load(currentPage - 1, query)); });
  next.addEventListener("click", () => { void run("Loading customers…", () => load(currentPage + 1, query)); });
  clear.addEventListener("click", () => { void selectCustomer(); });
  reload.addEventListener("click", () => { void selectCustomer(currentCustomer()); });
  keepEditing.addEventListener("click", () => { name.focus(); });
  bindFormAction(form, () => {
    const values = { name: name.value, email: email.value, status: formStatus.value, ...(id.value ? { id: id.value } : {}) };
    void run("Saving customer…", async () => {
      const saved = checkedResult(await app.callServerTool({ name: "save_demo_customer", arguments: values }));
      if (!isCustomer(saved)) throw new Error("The save returned an unexpected result. Search to check the record.");
      edit();
      await syncModelContext();
      searchInput.value = saved.Email;
      try {
        await load(1, saved.Email);
      } catch (cause) {
        throw new Error("Customer saved. Refresh the results by searching again.", { cause });
      }
      status.textContent = "Customer saved. Results refreshed.";
      editor.focus();
    });
  });

  bindFormAction(messageForm, () => {
    if (!canSendMessage) return;
    const text = draft.value.trim();
    if (!text) {
      showError("Enter a message before sending.");
      draft.focus();
      return;
    }
    void run("Sending message…", async () => {
      const result = await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
      if (result.isError) throw new Error("The host did not accept the message.");
      draft.value = "";
      status.textContent = "Message sent.";
    });
  });

  modeToggle.addEventListener("click", () => {
    const target = displayTarget();
    if (!target || !app.getHostContext()?.availableDisplayModes?.includes(target)) return;
    void run(undefined, async () => {
      const revision = displayModeRevision;
      const result = await app.requestDisplayMode({ mode: target });
      if (revision === displayModeRevision) displayMode = result.mode;
    });
  });

  return { start, refresh, updateHostContext };
}

const hostTokens = {
  "--color-background-primary": ["--apps-bg", "--apps-surface-raised"],
  "--color-background-secondary": ["--apps-surface"],
  "--color-text-primary": ["--apps-text"],
  "--color-text-secondary": ["--apps-text-secondary"],
  "--color-text-tertiary": ["--apps-text-tertiary"],
  "--color-border-primary": ["--apps-border"],
  "--color-border-secondary": ["--apps-border-strong"],
  "--color-ring-primary": ["--apps-ring"],
  "--font-sans": ["--apps-font-sans"],
  "--font-mono": ["--apps-font-mono"],
  "--border-radius-xs": ["--apps-radius-xs"],
  "--border-radius-sm": ["--apps-radius-sm"],
  "--border-radius-md": ["--apps-radius-md"],
  "--border-radius-lg": ["--apps-radius-lg"],
  "--border-radius-xl": ["--apps-radius-xl"],
  "--border-radius-full": ["--apps-radius-full"]
} satisfies Partial<Record<McpUiStyleVariableKey, string[]>>;

let previousVariables: string[] = [];

function applyHostAppearance(context?: McpUiHostContext) {
  if (context?.theme) setAppsTheme(context.theme);
  if (!context?.styles) return;
  const { variables, css } = context.styles;
  const root = document.documentElement.style;
  for (const key of previousVariables) root.removeProperty(key);
  previousVariables = Object.keys(variables ?? {});
  if (variables) applyHostStyleVariables(variables);
  // Removing an override restores the theme's original token, including light-dark() values.
  for (const [key, tokens] of Object.entries(hostTokens)) {
    for (const token of tokens) {
      if (root.getPropertyValue(key)) root.setProperty(token, `var(${key})`);
      else root.removeProperty(token);
    }
  }

  // The SDK inserts its font stylesheet only once.
  const fonts = document.getElementById("__mcp-host-fonts");
  if (fonts?.textContent !== css?.fonts) {
    fonts?.remove();
    if (css?.fonts) applyHostFonts(css.fonts);
  }
}

function bindGalleryLinks(app: App) {
  const gallery = document.getElementById("rich-components");
  const status = gallery?.querySelector<HTMLElement>("[data-link-status]");
  if (!gallery || !status) return;
  gallery.addEventListener("click", async event => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!link || !["https:", "http:"].includes(link.protocol) || link.origin === location.origin) return;
    event.preventDefault();
    if (!app.getHostCapabilities()?.openLinks) {
      status.textContent = "Opening external links is unavailable in this host.";
      return;
    }
    status.textContent = "";
    try {
      const result = await app.openLink({ url: link.href });
      if (result.isError) status.textContent = "The host declined to open the link.";
    } catch {
      status.textContent = "The host could not open the link.";
    }
  });
}

const dashboard = document.querySelector<HTMLElement>("[data-customer-app]");
if (window.parent !== window) {
  const app = new App(
    { name: "incursa-apps-ui-showcase", version: "0.1.0" },
    dashboard ? { availableDisplayModes: ["inline", "fullscreen"] } : undefined
  );
  bindGalleryLinks(app);
  const controls = dashboard && bindDashboard(dashboard, app);
  app.onhostcontextchanged = context => {
    applyHostAppearance(context);
    controls?.updateHostContext(context);
  };
  app.ontoolresult = () => { void controls?.refresh(); };
  app.connect().then(() => {
    applyHostAppearance(app.getHostContext());
    controls?.start();
  }).catch(() => {
    const status = dashboard?.querySelector("[data-customer-status]");
    if (status) status.textContent = "The MCP host connection could not be established.";
  });
}
