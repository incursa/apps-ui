export type AppsTheme = "light" | "dark" | "system";
export type AppsToastDetail = { message: string; tone?: "info" | "success" | "warning" | "danger"; duration?: number };

const resolveTheme = (theme: AppsTheme): "light" | "dark" => theme === "system"
  ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;

export function setAppsTheme(theme: AppsTheme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = resolveTheme(theme);
  root.dataset.themeMode = theme;
  root.style.colorScheme = resolveTheme(theme);
  root.dispatchEvent(new CustomEvent("apps-theme-change", { bubbles: true, detail: { theme, resolvedTheme: resolveTheme(theme) } }));
}

class AppsTabsElement extends HTMLElement {
  connectedCallback(): void {
    this.classList.add("apps-tabs");
    this.addEventListener("click", this.onClick);
    this.addEventListener("keydown", this.onKeyDown);
    this.sync();
  }
  disconnectedCallback(): void { this.removeEventListener("click", this.onClick); this.removeEventListener("keydown", this.onKeyDown); }
  private tabs = (): HTMLElement[] => [...this.querySelectorAll<HTMLElement>('[role="tab"]')];
  private select(tab: HTMLElement, focus = false): void {
    for (const item of this.tabs()) { const selected = item === tab; item.setAttribute("aria-selected", String(selected)); item.tabIndex = selected ? 0 : -1; const panel = this.querySelector<HTMLElement>(`#${CSS.escape(item.getAttribute("aria-controls") ?? "")}`); if (panel) panel.hidden = !selected; }
    if (focus) tab.focus();
    this.dispatchEvent(new CustomEvent("apps-tab-change", { bubbles: true, detail: { id: tab.id } }));
  }
  private sync(): void { const tabs = this.tabs(); if (tabs.length) this.select(tabs.find(x => x.getAttribute("aria-selected") === "true") ?? tabs[0]); }
  private onClick = (event: Event): void => { const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]'); if (tab && this.contains(tab)) this.select(tab); };
  private onKeyDown = (event: KeyboardEvent): void => { if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return; const tabs = this.tabs(); const current = tabs.indexOf(event.target as HTMLElement); if (current < 0) return; event.preventDefault(); const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length; this.select(tabs[next], true); };
}

class AppsDialogTriggerElement extends HTMLElement {
  connectedCallback(): void { this.addEventListener("click", this.open); }
  disconnectedCallback(): void { this.removeEventListener("click", this.open); }
  private open = (): void => { const target = document.querySelector<HTMLDialogElement>(this.getAttribute("target") ?? ""); target?.showModal(); };
}

class AppsToastRegionElement extends HTMLElement {
  connectedCallback(): void { this.classList.add("apps-toast-region"); this.setAttribute("aria-live", "polite"); document.addEventListener("apps-toast", this.onToast as EventListener); }
  disconnectedCallback(): void { document.removeEventListener("apps-toast", this.onToast as EventListener); }
  private onToast = (event: CustomEvent<AppsToastDetail>): void => {
    const toast = document.createElement("div"); toast.className = "apps-toast"; toast.dataset.tone = event.detail.tone ?? "info"; toast.setAttribute("role", event.detail.tone === "danger" ? "alert" : "status"); toast.textContent = event.detail.message; this.append(toast);
    setTimeout(() => toast.remove(), event.detail.duration ?? 4500);
  };
}

class AppsSortableTableElement extends HTMLElement {
  connectedCallback(): void { this.addEventListener("click", this.sort); }
  disconnectedCallback(): void { this.removeEventListener("click", this.sort); }
  private sort = (event: Event): void => {
    const header = (event.target as Element).closest<HTMLElement>("[data-sort]"); const table = this.querySelector("table"); const body = table?.tBodies[0]; if (!header || !body) return;
    const index = Array.from(header.parentElement!.children).indexOf(header); const direction = header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const other of table!.querySelectorAll<HTMLElement>("[aria-sort]")) other.removeAttribute("aria-sort"); header.setAttribute("aria-sort", direction);
    const rows = Array.from(body.querySelectorAll("tr")); const numeric = header.dataset.type === "number"; rows.sort((a,b) => { const av=a.querySelectorAll("th,td")[index]?.textContent?.trim() ?? ""; const bv=b.querySelectorAll("th,td")[index]?.textContent?.trim() ?? ""; const result=numeric ? Number(av)-Number(bv) : av.localeCompare(bv, undefined, {numeric:true,sensitivity:"base"}); return direction === "ascending" ? result : -result; }); body.append(...rows);
    this.dispatchEvent(new CustomEvent("apps-sort-change", { bubbles: true, detail: { key: header.dataset.sort, direction } }));
  };
}

export function showAppsToast(detail: AppsToastDetail): void { document.dispatchEvent(new CustomEvent("apps-toast", { detail })); }
export function registerAppsUi(): void {
  const elements: Record<string, CustomElementConstructor> = { "apps-tabs": AppsTabsElement, "apps-dialog-trigger": AppsDialogTriggerElement, "apps-toast-region": AppsToastRegionElement, "apps-sortable-table": AppsSortableTableElement };
  for (const [name, ctor] of Object.entries(elements)) if (!customElements.get(name)) customElements.define(name, ctor);
}
registerAppsUi();

declare global { interface HTMLElementTagNameMap { "apps-tabs": AppsTabsElement; "apps-dialog-trigger": AppsDialogTriggerElement; "apps-toast-region": AppsToastRegionElement; "apps-sortable-table": AppsSortableTableElement; } }
