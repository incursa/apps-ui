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

import { AppsDateRangeElement, type AppsDateRange } from "./date-range";
import { AppsCodeBlockElement, AppsIconElement } from "./content";
import type { AppsThemeChangeDetail } from "./theme";

export type { AppsDateRange } from "./date-range";
export type { AppsIconName } from "./content";
export { setAppsTheme, type AppsTheme, type AppsThemeChangeDetail } from "./theme";

export type AppsToastDetail = { message: string; tone?: "info" | "success" | "warning" | "danger"; duration?: number };
export type AppsTabChangeDetail = { id: string };
export type AppsSortChangeDetail = { key?: string; direction: "ascending" | "descending" };
export type AppsComboboxChangeDetail = { value: string; label: string };
export type AppsMenuSelectDetail = { value: string };
export type AppsTagsChangeDetail = { values: string[] };
export type AppsRowToggleDetail = { id: string; expanded: boolean };

let componentId = 0;
const nextId = (prefix: string): string => `${prefix}-${++componentId}`;

const ensureButton = Symbol();

class AppsButtonElement extends HTMLElement {
  static observedAttributes = ["class", "type", "disabled", "name", "value", "form", "formaction", "formmethod", "formenctype", "formtarget", "formnovalidate", "popovertarget", "popovertargetaction", "aria-labelledby", "variant", "tone", "size", "label", "aria-label", "aria-pressed", "aria-expanded", "aria-controls", "aria-haspopup", "aria-describedby", "title"];
  private control?: HTMLButtonElement;
  private forwardedClasses = new Set<string>();

  connectedCallback(): void {
    this.classList.add("apps-component-host");
    queueMicrotask(() => { if (this.isConnected) this[ensureButton](); });
  }

  [ensureButton](): void {
    if (this.control) return;
    this.control = this.querySelector<HTMLButtonElement>(":scope > button[data-apps-control]") ?? undefined;
    if (!this.control) {
      const button = document.createElement("button");
      button.dataset.appsControl = "";
      while (this.firstChild) button.append(this.firstChild);
      this.append(button);
      this.control = button;
    }
    this.sync();
  }

  attributeChangedCallback(name: string, previous: string | null): void { this.sync(name, previous); }
  override click(): void { this.control?.click(); }
  override focus(options?: FocusOptions): void { this.control?.focus(options); }

  private sync(changed?: string, previous?: string | null): void {
    const button = this.control;
    if (!button) return;
    button.classList.add("apps-btn");
    button.classList.toggle("apps-icon-btn", this.localName === "apps-icon-button");
    for (const className of this.forwardedClasses) button.classList.remove(className);
    this.forwardedClasses = new Set([...this.classList].filter(className => className !== "apps-component-host"));
    for (const className of this.forwardedClasses) button.classList.add(className);
    button.type = (this.getAttribute("type") as "button" | "submit" | "reset" | null) ?? "button";
    button.disabled = this.hasAttribute("disabled");
    for (const name of ["name", "value", "form", "formaction", "formmethod", "formenctype", "formtarget", "formnovalidate", "popovertarget", "popovertargetaction", "aria-labelledby", "title", "aria-pressed", "aria-expanded", "aria-controls", "aria-haspopup", "aria-describedby"]) {
      if (name === "aria-describedby") {
        const ids = new Set(button.getAttribute(name)?.split(/\s+/).filter(Boolean));
        if (changed === name) for (const id of previous?.split(/\s+/) ?? []) ids.delete(id);
        for (const id of this.getAttribute(name)?.split(/\s+/) ?? []) if (id) ids.add(id);
        if (ids.size) button.setAttribute(name, [...ids].join(" ")); else button.removeAttribute(name);
        continue;
      }
      if (["aria-expanded", "aria-controls", "aria-haspopup"].includes(name) && changed && changed !== name) continue;
      const value = this.getAttribute(name);
      if (value === null) button.removeAttribute(name); else button.setAttribute(name, value);
    }
    const label = this.getAttribute("aria-label") ?? this.getAttribute("label");
    if (label) button.setAttribute("aria-label", label); else button.removeAttribute("aria-label");
    button.dataset.variant = this.getAttribute("variant") ?? "primary";
    const tone = this.getAttribute("tone");
    const size = this.getAttribute("size");
    if (tone) button.dataset.tone = tone; else delete button.dataset.tone;
    if (size) button.dataset.size = size; else delete button.dataset.size;
  }
}

class AppsIconButtonElement extends AppsButtonElement {}

class AppsToneElement extends HTMLElement {
  static observedAttributes = ["tone", "role"];
  private automatic = !this.hasAttribute("role");
  private updatingRole = false;
  protected componentClass = "";
  protected defaultRole?: string;

  connectedCallback(): void { this.sync(); }
  attributeChangedCallback(name: string): void {
    if (this.updatingRole) return;
    if (name === "role") this.automatic = !this.hasAttribute("role");
    this.sync();
  }

  protected sync(): void {
    if (this.componentClass) this.classList.add(this.componentClass);
    const tone = this.getAttribute("tone");
    if (tone) this.dataset.tone = tone; else delete this.dataset.tone;
    if (!this.defaultRole || !this.automatic) return;
    this.updatingRole = true;
    this.setAttribute("role", tone === "danger" ? "alert" : this.defaultRole);
    this.updatingRole = false;
  }
}

class AppsBadgeElement extends AppsToneElement {
  static override observedAttributes = [...AppsToneElement.observedAttributes, "size"];
  protected override componentClass = "apps-badge";

  protected override sync(): void {
    super.sync();
    const size = this.getAttribute("size");
    if (size) this.dataset.size = size; else delete this.dataset.size;
  }
}
class AppsAlertElement extends AppsToneElement { protected override componentClass = "apps-alert"; protected override defaultRole = "status"; }
class AppsCardElement extends HTMLElement { connectedCallback(): void { this.classList.add("apps-card"); } }
class AppsEmptyStateElement extends HTMLElement { connectedCallback(): void { this.classList.add("apps-empty"); } }

class AppsTabsElement extends HTMLElement {
  connectedCallback(): void {
    this.classList.add("apps-tabs");
    this.addEventListener("click", this.onClick);
    this.addEventListener("keydown", this.onKeyDown);
    if (this.tabs().length) this.sync();
    else queueMicrotask(() => { if (this.isConnected) this.sync(); });
  }
  disconnectedCallback(): void { this.removeEventListener("click", this.onClick); this.removeEventListener("keydown", this.onKeyDown); }
  private tabs = (): HTMLElement[] => [...this.querySelectorAll<HTMLElement>('[role="tab"]')].filter(tab => tab.closest("apps-tabs") === this);
  private select(tab: HTMLElement, focus = false): void {
    for (const item of this.tabs()) {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const id = item.getAttribute("aria-controls");
      const panel = id && this.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
      if (panel && panel.closest("apps-tabs") === this) panel.hidden = !selected;
    }
    if (focus) tab.focus();
    this.dispatchEvent(new CustomEvent("apps-tab-change", { bubbles: true, detail: { id: tab.id } }));
  }
  private sync(): void { const tabs = this.tabs(); if (tabs.length) this.select(tabs.find(x => x.getAttribute("aria-selected") === "true") ?? tabs[0]); }
  private onClick = (event: Event): void => { const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]'); if (tab?.closest("apps-tabs") === this) this.select(tab); };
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
    const header = (event.target as Element).closest<HTMLElement>("[data-sort]");
    const table = this.querySelector("table");
    const body = table?.tBodies[0];
    if (!header || !table || !body || header.closest("table") !== table) return;
    const index = Array.from(header.parentElement!.children).indexOf(header);
    const direction = header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const other of table.querySelectorAll("[aria-sort]")) {
      if (other.closest("table") === table) other.removeAttribute("aria-sort");
    }
    header.setAttribute("aria-sort", direction);

    const rows = Array.from(body.querySelectorAll<HTMLTableRowElement>(":scope > tr"));
    const byId = new Map(rows.filter(row => row.id).map(row => [row.id, row]));
    const details = new Set<HTMLTableRowElement>();
    const children = new Map<HTMLTableRowElement, HTMLTableRowElement[]>();
    for (const row of rows) {
      const group: HTMLTableRowElement[] = [];
      for (const trigger of row.querySelectorAll("[data-row-toggle][aria-controls]")) {
        if (trigger.closest("tr") !== row) continue;
        const detail = byId.get(trigger.getAttribute("aria-controls")!);
        if (detail && detail !== row && !details.has(detail)) {
          details.add(detail);
          group.push(detail);
        }
      }
      if (group.length) children.set(row, group.reverse());
    }
    const records = rows.filter(row => !details.has(row)).map(row => {
      const cell = row.querySelectorAll<HTMLElement>(":scope > td, :scope > th")[index];
      let value = "";
      if (cell) {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          if (text.parentElement?.closest("table") === table) value += text.textContent;
        }
      }
      return { row, value: value.trim() };
    });
    records.sort((a, b) => {
      const result = header.dataset.type === "number" ? Number(a.value) - Number(b.value)
        : a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: "base" });
      return direction === "ascending" ? result : -result;
    });
    // Each detail has one owner. Move its whole subtree before the next record.
    for (const record of records) {
      const pending = [record.row];
      while (pending.length) {
        const row = pending.pop()!;
        body.append(row);
        const group = children.get(row);
        if (group) pending.push(...group);
      }
    }
    this.dispatchEvent(new CustomEvent("apps-sort-change", { bubbles: true, detail: { key: header.dataset.sort, direction } }));
  };
}

function nativeTrigger(host?: HTMLElement): HTMLElement | undefined {
  if (host instanceof AppsButtonElement) host[ensureButton]();
  return host?.querySelector<HTMLElement>(":scope > button[data-apps-control]") ?? host;
}

// One Escape dismisses only the newest open layer, including hover-only tooltips.
const overlays = new Map<HTMLElement, () => void>();

function dismissTopOverlay(event: KeyboardEvent): void {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const top = [...overlays].at(-1);
  if (!top) return;
  const [layer, dismiss] = top;
  // A nested native popover can leave focus on its opener.
  const nativeLayer = event.target instanceof Element ? event.target.closest("dialog[open], [popover]") : null;
  if (nativeLayer && !nativeLayer.contains(layer)) return;
  if (layer.querySelector(":is(dialog[open], :popover-open)")) return;
  event.preventDefault();
  dismiss();
}

function trackOverlay(layer: HTMLElement, dismiss: () => void): void {
  overlays.set(layer, dismiss);
  document.addEventListener("keydown", dismissTopOverlay);
}

function untrackOverlay(layer: HTMLElement): void {
  overlays.delete(layer);
  if (!overlays.size) document.removeEventListener("keydown", dismissTopOverlay);
}

const disabledItem = (item: HTMLElement): boolean => item.matches('[disabled], [aria-disabled="true"]');

class AppsTooltipElement extends HTMLElement {
  static observedAttributes = ["for"];
  private target?: HTMLElement;
  private showTimer?: ReturnType<typeof setTimeout>;

  connectedCallback(): void {
    this.classList.add("apps-tooltip");
    this.id ||= nextId("apps-tooltip");
    this.setAttribute("role", "tooltip");
    this.hidden = true;
    queueMicrotask(() => { if (this.isConnected) this.connectTarget(); });
  }
  disconnectedCallback(): void { this.disconnectTarget(); }
  attributeChangedCallback(): void { queueMicrotask(() => { if (this.isConnected) this.connectTarget(); }); }

  show(): void {
    clearTimeout(this.showTimer);
    const delay = Number(this.getAttribute("delay") ?? 250);
    this.showTimer = setTimeout(() => {
      if (!this.target) return;
      this.hidden = false;
      trackOverlay(this, this.onHide);
      const targetRect = this.target.getBoundingClientRect();
      const tooltipRect = this.getBoundingClientRect();
      this.style.left = `${Math.max(8, targetRect.left + targetRect.width / 2 - tooltipRect.width / 2)}px`;
      this.style.top = `${Math.max(8, targetRect.top - tooltipRect.height - 8)}px`;
    }, Number.isFinite(delay) ? delay : 250);
  }
  hide(): void { clearTimeout(this.showTimer); this.hidden = true; untrackOverlay(this); }

  private connectTarget(): void {
    this.disconnectTarget();
    const id = this.getAttribute("for");
    const candidate = id ? document.getElementById(id) ?? undefined : undefined;
    this.target = nativeTrigger(candidate);
    if (!this.target) return;
    const describedBy = new Set((this.target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
    describedBy.add(this.id);
    this.target.setAttribute("aria-describedby", [...describedBy].join(" "));
    this.target.addEventListener("pointerenter", this.onShow);
    this.target.addEventListener("pointerleave", this.onHide);
    this.target.addEventListener("focus", this.onShow);
    this.target.addEventListener("blur", this.onHide);
  }
  private disconnectTarget(): void {
    this.hide();
    if (!this.target) return;
    this.target.removeEventListener("pointerenter", this.onShow);
    this.target.removeEventListener("pointerleave", this.onHide);
    this.target.removeEventListener("focus", this.onShow);
    this.target.removeEventListener("blur", this.onHide);
    const describedBy = (this.target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(value => value && value !== this.id);
    if (describedBy.length) this.target.setAttribute("aria-describedby", describedBy.join(" ")); else this.target.removeAttribute("aria-describedby");
    this.target = undefined;
  }
  private onShow = (): void => this.show();
  private onHide = (): void => this.hide();
}

class AppsMenuElement extends HTMLElement {
  private trigger?: HTMLElement;
  private menu?: HTMLElement;
  connectedCallback(): void {
    this.classList.add("apps-menu-host");
    queueMicrotask(() => { if (this.isConnected) this.initialize(); });
  }
  private initialize(): void {
    if (this.trigger || this.menu) return;
    const triggerHost = this.querySelector<HTMLElement>("[data-apps-menu-trigger]") ?? undefined;
    this.trigger = nativeTrigger(triggerHost);
    this.menu = this.querySelector<HTMLElement>('[role="menu"]') ?? undefined;
    if (!this.trigger || !this.menu) return;
    this.menu.id ||= nextId("apps-menu");
    this.trigger.setAttribute("aria-haspopup", "menu");
    this.trigger.setAttribute("aria-controls", this.menu.id);
    this.trigger.setAttribute("aria-expanded", "false");
    this.menu.classList.add("apps-popover", "apps-menu");
    this.menu.hidden = true;
    this.trigger.addEventListener("click", this.toggle);
    this.trigger.addEventListener("keydown", this.onTriggerKeyDown);
    this.menu.addEventListener("keydown", this.onMenuKeyDown);
    this.menu.addEventListener("click", this.onMenuClick);
    document.addEventListener("click", this.onDocumentClick);
  }
  disconnectedCallback(): void {
    this.close();
    this.trigger?.removeEventListener("click", this.toggle);
    this.trigger?.removeEventListener("keydown", this.onTriggerKeyDown);
    this.menu?.removeEventListener("keydown", this.onMenuKeyDown);
    this.menu?.removeEventListener("click", this.onMenuClick);
    document.removeEventListener("click", this.onDocumentClick);
    this.trigger = undefined;
    this.menu = undefined;
  }
  open(focusFirst = false): void {
    if (!this.trigger || !this.menu) return;
    trackOverlay(this, () => this.close(this.contains(document.activeElement) || document.activeElement === document.body));
    this.menu.hidden = false;
    this.trigger.setAttribute("aria-expanded", "true");
    if (focusFirst) this.items()[0]?.focus();
  }
  close(restoreFocus = false): void {
    if (!this.trigger || !this.menu) return;
    untrackOverlay(this);
    this.menu.hidden = true;
    this.trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) this.trigger.focus();
  }
  private items = (): HTMLElement[] => [...(this.menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    .filter(item => item.closest("apps-menu") === this && !disabledItem(item));
  private toggle = (): void => { if (this.menu?.hidden) this.open(); else this.close(); };
  private onTriggerKeyDown = (event: KeyboardEvent): void => { if (["ArrowDown", "Enter", " "].includes(event.key)) { event.preventDefault(); this.open(true); } };
  private onMenuKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || (event.target as Element).closest("apps-menu") !== this) return;
    const items = this.items();
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) || !items.length) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (Math.max(current, 0) + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  };
  private onMenuClick = (event: Event): void => {
    const item = (event.target as Element).closest<HTMLElement>('[role="menuitem"]');
    if (!item || item.closest("apps-menu") !== this) return;
    if (disabledItem(item)) { event.preventDefault(); return; }
    this.dispatchEvent(new CustomEvent<AppsMenuSelectDetail>("apps-menu-select", { bubbles: true, detail: { value: item.dataset.value ?? item.textContent?.trim() ?? "" } }));
    this.close(true);
  };
  private onDocumentClick = (event: Event): void => { if (!this.contains(event.target as Node)) this.close(); };
}

class AppsComboboxElement extends HTMLElement {
  private input?: HTMLInputElement;
  private listbox?: HTMLElement;
  private active?: HTMLElement;
  connectedCallback(): void {
    this.classList.add("apps-combobox");
    queueMicrotask(() => { if (this.isConnected) this.initialize(); });
  }
  private initialize(): void {
    if (this.input || this.listbox) return;
    this.input = this.querySelector<HTMLInputElement>('input[role="combobox"], input') ?? undefined;
    this.listbox = this.querySelector<HTMLElement>('[role="listbox"]') ?? undefined;
    if (!this.input || !this.listbox) return;
    this.listbox.id ||= nextId("apps-listbox");
    this.input.classList.add("apps-input");
    this.input.setAttribute("role", "combobox");
    this.input.setAttribute("aria-autocomplete", "list");
    this.input.setAttribute("aria-controls", this.listbox.id);
    this.input.setAttribute("aria-expanded", "false");
    this.listbox.classList.add("apps-listbox");
    this.listbox.hidden = true;
    this.allOptions().forEach(option => { option.id ||= nextId("apps-option"); option.tabIndex = -1; });
    this.input.addEventListener("input", this.onInput);
    this.input.addEventListener("keydown", this.onKeyDown);
    this.addEventListener("focusout", this.onFocusOut);
    this.listbox.addEventListener("mousedown", this.onMouseDown);
    this.listbox.addEventListener("click", this.onClick);
    document.addEventListener("click", this.onDocumentClick);
  }
  disconnectedCallback(): void {
    this.close();
    this.input?.removeEventListener("input", this.onInput);
    this.input?.removeEventListener("keydown", this.onKeyDown);
    this.removeEventListener("focusout", this.onFocusOut);
    this.listbox?.removeEventListener("mousedown", this.onMouseDown);
    this.listbox?.removeEventListener("click", this.onClick);
    document.removeEventListener("click", this.onDocumentClick);
    this.input = undefined;
    this.listbox = undefined;
  }
  open(): void {
    if (!this.input || !this.listbox || !this.listbox.hidden) return;
    trackOverlay(this, () => this.close());
    this.listbox.hidden = false;
    this.input.setAttribute("aria-expanded", "true");
  }
  close(): void {
    untrackOverlay(this);
    if (this.listbox) this.listbox.hidden = true;
    this.input?.setAttribute("aria-expanded", "false");
    this.activate();
  }
  private allOptions = (): HTMLElement[] => [...(this.listbox?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  private selectable = (option: HTMLElement): boolean => !option.hidden && !disabledItem(option);
  private select(option: HTMLElement): void {
    if (!this.input || !this.listbox?.contains(option) || this.listbox.hidden || !this.selectable(option)) return;
    const label = option.textContent?.trim() ?? "";
    const value = option.dataset.value ?? label;
    this.input.value = label;
    this.input.dataset.value = value;
    for (const item of this.allOptions()) item.setAttribute("aria-selected", String(item === option));
    this.dispatchEvent(new CustomEvent<AppsComboboxChangeDetail>("apps-combobox-change", { bubbles: true, detail: { value, label } }));
    this.close();
  }
  private activate(option?: HTMLElement): void {
    this.active?.removeAttribute("data-active");
    this.active = option;
    if (!option) {
      this.input?.removeAttribute("aria-activedescendant");
      return;
    }
    option.id ||= nextId("apps-option");
    option.setAttribute("data-active", "");
    this.input?.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView?.({ block: "nearest" });
  }
  private onInput = (): void => {
    const query = this.input?.value.trim().toLocaleLowerCase() ?? "";
    if (!this.input) return;
    delete this.input.dataset.value;
    this.activate();
    for (const option of this.allOptions()) {
      option.setAttribute("aria-selected", "false");
      option.hidden = query.length > 0 && !(option.textContent ?? "").toLocaleLowerCase().includes(query);
    }
    this.open();
  };
  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Tab") { this.close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.open();
      const options = this.allOptions().filter(this.selectable);
      const current = this.active ? options.indexOf(this.active) : -1;
      const next = event.key === "ArrowDown" ? current + 1 : current <= 0 ? options.length - 1 : current - 1;
      this.activate(options[next] ?? options[0]);
    } else if (event.key === "Enter" && this.active) {
      event.preventDefault();
      this.select(this.active);
    }
  };
  private onFocusOut = (event: FocusEvent): void => {
    if (!(event.relatedTarget instanceof Node) || !this.contains(event.relatedTarget)) this.close();
  };
  // Keep focus on the input until click commits the choice.
  private onMouseDown = (event: MouseEvent): void => {
    if ((event.target as Element).closest('[role="option"]')) event.preventDefault();
  };
  private onClick = (event: Event): void => {
    const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
    if (!option) return;
    event.preventDefault();
    this.select(option);
  };
  private onDocumentClick = (event: Event): void => { if (!this.contains(event.target as Node)) this.close(); };
}

class AppsTagInputElement extends HTMLElement {
  private input?: HTMLInputElement;
  private region?: HTMLElement;
  connectedCallback(): void {
    this.classList.add("apps-tag-input");
    queueMicrotask(() => { if (this.isConnected) this.initialize(); });
  }
  disconnectedCallback(): void {
    this.input?.removeEventListener("keydown", this.onKeyDown);
    this.region?.removeEventListener("click", this.onClick);
    this.input = undefined;
    this.region = undefined;
  }
  get values(): string[] { return [...(this.region?.querySelectorAll<HTMLElement>(".apps-tag[data-value]") ?? [])].map(tag => tag.dataset.value ?? "").filter(Boolean); }
  add(value: string): void {
    const normalized = value.trim();
    if (!normalized || this.values.some(existing => existing.toLocaleLowerCase() === normalized.toLocaleLowerCase()) || !this.region) return;
    const tag = document.createElement("span");
    tag.className = "apps-tag";
    tag.dataset.value = normalized;
    const label = document.createElement("span");
    label.textContent = normalized;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.appsTagRemove = "";
    remove.setAttribute("aria-label", `Remove ${normalized}`);
    remove.textContent = "×";
    tag.append(label, remove);
    const name = this.getAttribute("name");
    if (name) {
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = name;
      hidden.value = normalized;
      hidden.dataset.appsTagValue = "";
      tag.append(hidden);
    } else tag.dataset.appsTagValue = "";
    this.region.append(tag);
    this.emitChange();
  }
  removeTag(value: string): void {
    const tag = [...(this.region?.querySelectorAll<HTMLElement>(".apps-tag") ?? [])].find(item => item.dataset.value === value);
    if (!tag) return;
    tag.remove();
    this.emitChange();
  }
  private initialize(): void {
    if (this.input || this.region) return;
    this.input = this.querySelector<HTMLInputElement>('input:not([type="hidden"])') ?? undefined;
    this.region = this.querySelector<HTMLElement>("[data-apps-tags]") ?? undefined;
    if (!this.input) return;
    if (!this.region) {
      this.region = document.createElement("div");
      this.region.dataset.appsTags = "";
      this.prepend(this.region);
    }
    this.input.classList.add("apps-tag-input__input");
    this.input.addEventListener("keydown", this.onKeyDown);
    this.region.addEventListener("click", this.onClick);
    for (const value of (this.getAttribute("value") ?? "").split(",")) this.add(value);
  }
  private emitChange(): void { this.dispatchEvent(new CustomEvent<AppsTagsChangeDetail>("apps-tags-change", { bubbles: true, detail: { values: this.values } })); }
  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.input) return;
    if ((event.key === "Enter" || event.key === ",") && this.input.value.trim()) { event.preventDefault(); this.add(this.input.value); this.input.value = ""; }
    else if (event.key === "Backspace" && !this.input.value) { const last = this.values.at(-1); if (last) this.removeTag(last); }
  };
  private onClick = (event: Event): void => {
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-apps-tag-remove]");
    const tag = button?.closest<HTMLElement>(".apps-tag");
    if (tag?.dataset.value) { this.removeTag(tag.dataset.value); this.input?.focus(); }
  };
}

class AppsExpandableTableElement extends HTMLElement {
  connectedCallback(): void {
    this.addEventListener("click", this.onClick);
    queueMicrotask(() => { if (this.isConnected) this.sync(); });
  }
  private sync(): void {
    for (const trigger of this.querySelectorAll<HTMLElement>("[data-row-toggle][aria-controls]")) {
      if (trigger.closest("apps-expandable-table") !== this) continue;
      const row = document.getElementById(trigger.getAttribute("aria-controls") ?? "");
      trigger.setAttribute("aria-expanded", String(row?.closest("apps-expandable-table") === this && !row.hidden));
    }
  }
  disconnectedCallback(): void { this.removeEventListener("click", this.onClick); }
  private onClick = (event: Event): void => {
    const trigger = (event.target as Element).closest<HTMLElement>("[data-row-toggle][aria-controls]");
    if (trigger?.closest("apps-expandable-table") !== this) return;
    const id = trigger.getAttribute("aria-controls") ?? "";
    const row = document.getElementById(id);
    if (row?.closest("apps-expandable-table") !== this) return;
    row.hidden = !row.hidden;
    trigger.setAttribute("aria-expanded", String(!row.hidden));
    this.dispatchEvent(new CustomEvent<AppsRowToggleDetail>("apps-row-toggle", { bubbles: true, detail: { id, expanded: !row.hidden } }));
  };
}

export function showAppsToast(detail: AppsToastDetail): void { document.dispatchEvent(new CustomEvent("apps-toast", { detail })); }
export function registerAppsUi(): void {
  const elements: Record<string, CustomElementConstructor> = {
    "apps-button": AppsButtonElement,
    "apps-icon-button": AppsIconButtonElement,
    "apps-badge": AppsBadgeElement,
    "apps-alert": AppsAlertElement,
    "apps-card": AppsCardElement,
    "apps-empty-state": AppsEmptyStateElement,
    "apps-tabs": AppsTabsElement,
    "apps-dialog-trigger": AppsDialogTriggerElement,
    "apps-toast-region": AppsToastRegionElement,
    "apps-sortable-table": AppsSortableTableElement,
    "apps-tooltip": AppsTooltipElement,
    "apps-menu": AppsMenuElement,
    "apps-combobox": AppsComboboxElement,
    "apps-tag-input": AppsTagInputElement,
    "apps-expandable-table": AppsExpandableTableElement,
    "apps-date-range": AppsDateRangeElement,
    "apps-code-block": AppsCodeBlockElement,
    "apps-icon": AppsIconElement,
  };
  for (const [name, ctor] of Object.entries(elements)) if (!customElements.get(name)) customElements.define(name, ctor);
}
registerAppsUi();

declare global {
  interface HTMLElementTagNameMap {
    "apps-button": AppsButtonElement;
    "apps-icon-button": AppsIconButtonElement;
    "apps-badge": AppsBadgeElement;
    "apps-alert": AppsAlertElement;
    "apps-card": AppsCardElement;
    "apps-empty-state": AppsEmptyStateElement;
    "apps-tabs": AppsTabsElement;
    "apps-dialog-trigger": AppsDialogTriggerElement;
    "apps-toast-region": AppsToastRegionElement;
    "apps-sortable-table": AppsSortableTableElement;
    "apps-tooltip": AppsTooltipElement;
    "apps-menu": AppsMenuElement;
    "apps-combobox": AppsComboboxElement;
    "apps-tag-input": AppsTagInputElement;
    "apps-expandable-table": AppsExpandableTableElement;
    "apps-date-range": AppsDateRangeElement;
    "apps-code-block": AppsCodeBlockElement;
    "apps-icon": AppsIconElement;
  }
  interface AppsComponentEventMap {
    "apps-theme-change": CustomEvent<AppsThemeChangeDetail>;
    "apps-tab-change": CustomEvent<AppsTabChangeDetail>;
    "apps-sort-change": CustomEvent<AppsSortChangeDetail>;
    "apps-combobox-change": CustomEvent<AppsComboboxChangeDetail>;
    "apps-menu-select": CustomEvent<AppsMenuSelectDetail>;
    "apps-tags-change": CustomEvent<AppsTagsChangeDetail>;
    "apps-row-toggle": CustomEvent<AppsRowToggleDetail>;
    "apps-date-range-change": CustomEvent<AppsDateRange>;
  }
  interface HTMLElementEventMap extends AppsComponentEventMap {}
  interface DocumentEventMap extends AppsComponentEventMap { "apps-toast": CustomEvent<AppsToastDetail>; }
}
