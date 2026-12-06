import { App } from "@modelcontextprotocol/ext-apps";
import { setAppsTheme } from "@incursa/apps-ui/theme";

type Customer = { Id: string; Name: string; Email: string; Status: string };
type CustomerPage = { Items: Customer[]; Page: number; PageSize: number; Total: number };
type ToolResult = Awaited<ReturnType<App["callServerTool"]>>;

function readPage(value: unknown): CustomerPage {
  if (typeof value !== "object" || value === null) throw new Error("The customer tool returned no data.");
  const page = value as Partial<CustomerPage>;
  if (!Array.isArray(page.Items) || !page.Items.every(isCustomer) ||
      typeof page.Page !== "number" || typeof page.PageSize !== "number" || page.PageSize < 1 ||
      typeof page.Total !== "number") {
    throw new Error("The customer tool returned an unexpected result.");
  }
  return page as CustomerPage;
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Customer>;
  return [item.Id, item.Name, item.Email, item.Status].every(field => typeof field === "string");
}

function checkedResult(result: ToolResult): unknown {
  if (result.isError) {
    const message = result.content?.find(item => item.type === "text")?.text;
    throw new Error(message || "The customer tool could not complete the request.");
  }
  return result.structuredContent;
}

function bindDashboard(root: HTMLElement, app: App): () => Promise<void> {
  const rows = root.querySelector<HTMLTableSectionElement>("[data-customer-rows]")!;
  const search = root.querySelector<HTMLFormElement>("[data-customer-search]")!;
  const form = root.querySelector<HTMLFormElement>("[data-customer-form]")!;
  const fieldsets = root.querySelectorAll<HTMLFieldSetElement>("fieldset");
  const status = root.querySelector<HTMLElement>("[data-customer-status]")!;
  const error = root.querySelector<HTMLElement>("[data-customer-error]")!;
  const empty = root.querySelector<HTMLElement>("[data-customer-empty]")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-customer-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-customer-next]")!;
  const editor = root.querySelector<HTMLElement>("[data-customer-editor]")!;
  const clear = root.querySelector<HTMLButtonElement>("[data-customer-clear]")!;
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

  function updateControls(disabled: boolean) {
    fieldsets.forEach(fieldset => { fieldset.disabled = disabled; });
    rows.querySelectorAll("button").forEach(button => { button.disabled = disabled; });
    previous.disabled = disabled || currentPage <= 1;
    next.disabled = disabled || currentPage >= pageCount;
  }

  function edit(customer?: Customer) {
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
  }

  async function load(page: number, filter: string): Promise<void> {
    const result = await app.callServerTool({ name: "list_demo_customers", arguments: { query: filter, page, pageSize: 3 } });
    const data = readPage(checkedResult(result));
    query = filter;
    currentPage = data.Page;
    pageCount = Math.max(1, Math.ceil(data.Total / data.PageSize));
    root.querySelector("[data-customer-page]")!.textContent = `Page ${currentPage} of ${pageCount}`;
    empty.hidden = data.Items.length > 0;
    rows.replaceChildren(...data.Items.map(customer => {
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
      button.textContent = "Edit";
      button.setAttribute("aria-label", `Edit ${customer.Name}`);
      button.addEventListener("click", () => { edit(customer); name.focus(); });
      row.insertCell().append(button);
      return row;
    }));
    status.textContent = `${data.Total} matching customers.`;
  }

  async function run(message: string, operation: () => Promise<void>) {
    if (busy) return;
    busy = true;
    error.hidden = true;
    status.textContent = message;
    updateControls(true);
    try {
      await operation();
    } catch (cause) {
      status.textContent = "";
      error.textContent = cause instanceof Error ? cause.message : "The request failed.";
      error.hidden = false;
    } finally {
      busy = false;
      updateControls(false);
      if (refreshPending) {
        refreshPending = false;
        void refresh();
      }
    }
  }

  async function refresh() {
    if (busy) {
      refreshPending = true;
      return;
    }
    await run("Loading customers…", () => load(currentPage, query));
  }

  search.addEventListener("submit", event => {
    event.preventDefault();
    void run("Searching…", () => load(1, searchInput.value));
  });
  previous.addEventListener("click", () => { void run("Loading customers…", () => load(currentPage - 1, query)); });
  next.addEventListener("click", () => { void run("Loading customers…", () => load(currentPage + 1, query)); });
  clear.addEventListener("click", () => { edit(); name.focus(); });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const values = { name: name.value, email: email.value, status: formStatus.value, ...(id.value ? { id: id.value } : {}) };
    void run("Saving customer…", async () => {
      const saved = checkedResult(await app.callServerTool({ name: "save_demo_customer", arguments: values }));
      if (!isCustomer(saved)) throw new Error("The save returned an unexpected result. Search to check the record.");
      edit();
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
  return refresh;
}

const dashboard = document.querySelector<HTMLElement>("[data-customer-app]");
if (window.parent !== window) {
  const app = new App({ name: "incursa-apps-ui-showcase", version: "0.1.0" });
  const refresh = dashboard && bindDashboard(dashboard, app);
  app.onhostcontextchanged = context => { if (context.theme) setAppsTheme(context.theme); };
  app.ontoolresult = () => { if (refresh) void refresh(); };
  app.connect().then(() => {
    const theme = app.getHostContext()?.theme;
    if (theme) setAppsTheme(theme);
    if (refresh) void refresh();
  }).catch(() => {
    const status = dashboard?.querySelector("[data-customer-status]");
    if (status) status.textContent = "The MCP host connection could not be established.";
  });
}
