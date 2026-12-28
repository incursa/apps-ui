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

// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerAppsUi, showAppsToast } from "./index";

describe("apps ui custom elements", () => {
  beforeEach(() => { document.body.innerHTML = ""; registerAppsUi(); });
  it("switches tabs and panels with standard aria state", () => {
    document.body.innerHTML = `<apps-tabs><div role="tablist"><button id="a" role="tab" aria-controls="pa" aria-selected="true">A</button><button id="b" role="tab" aria-controls="pb">B</button></div><section id="pa" role="tabpanel">A</section><section id="pb" role="tabpanel">B</section></apps-tabs>`;
    const second = document.querySelector<HTMLButtonElement>("#b")!; second.click();
    expect(second.getAttribute("aria-selected")).toBe("true"); expect(document.querySelector<HTMLElement>("#pa")!.hidden).toBe(true); expect(document.querySelector<HTMLElement>("#pb")!.hidden).toBe(false);
  });
  it("renders and expires toast events", () => {
    vi.useFakeTimers(); document.body.innerHTML = `<apps-toast-region></apps-toast-region>`; showAppsToast({ message: "Saved", duration: 10 });
    expect(document.querySelector(".apps-toast")?.textContent).toBe("Saved"); vi.advanceTimersByTime(11); expect(document.querySelector(".apps-toast")).toBeNull(); vi.useRealTimers();
  });
  it("sorts a native table without replacing its semantics", () => {
    document.body.innerHTML = `<apps-sortable-table><table><thead><tr><th data-sort="name">Name</th></tr></thead><tbody><tr><td>Zed</td></tr><tr><td>Ada</td></tr></tbody></table></apps-sortable-table>`;
    document.querySelector<HTMLElement>("th")!.click(); expect(document.querySelector("tbody tr td")?.textContent).toBe("Ada");
  });
  it("upgrades the declarative button component to a native form control", async () => {
    document.body.innerHTML = `<form><apps-button class="consumer-class" type="submit" variant="secondary" size="sm" name="action" value="save">Save</apps-button></form>`;
    await Promise.resolve();
    const host = document.querySelector<HTMLElement>("apps-button")!;
    const button = host.querySelector<HTMLButtonElement>("button")!;
    expect(button.type).toBe("submit");
    expect(button.name).toBe("action");
    expect(button.value).toBe("save");
    expect(button.dataset.variant).toBe("secondary");
    expect(button.dataset.size).toBe("sm");
    expect(button.classList.contains("consumer-class")).toBe(true);
    expect(button.textContent).toBe("Save");
  });
  it("upgrades presentational custom elements while retaining their light DOM", () => {
    document.body.innerHTML = `<apps-card><apps-badge tone="success">Ready</apps-badge><apps-alert tone="danger">Failed</apps-alert></apps-card>`;
    expect(document.querySelector("apps-card")?.classList.contains("apps-card")).toBe(true);
    expect(document.querySelector("apps-badge")?.dataset.tone).toBe("success");
    expect(document.querySelector("apps-alert")?.getAttribute("role")).toBe("alert");
  });
  it("selects combobox options with keyboard navigation and a standard event", async () => {
    document.body.innerHTML = `<apps-combobox><input><div role="listbox"><div role="option" data-value="west">West</div><div role="option" data-value="east">East</div></div></apps-combobox>`;
    await Promise.resolve();
    const host = document.querySelector<HTMLElement>("apps-combobox")!;
    const input = host.querySelector<HTMLInputElement>("input")!;
    let value = "";
    host.addEventListener("apps-combobox-change", event => value = (event as CustomEvent).detail.value);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(input.value).toBe("West");
    expect(value).toBe("west");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });
  it("supports keyboard-operated menus and emits the selected value", async () => {
    document.body.innerHTML = `<apps-menu><button data-apps-menu-trigger>Actions</button><div role="menu"><button role="menuitem" data-value="edit">Edit</button></div></apps-menu>`;
    await Promise.resolve();
    const host = document.querySelector<HTMLElement>("apps-menu")!;
    const trigger = host.querySelector<HTMLButtonElement>("[data-apps-menu-trigger]")!;
    let value = "";
    host.addEventListener("apps-menu-select", event => value = (event as CustomEvent).detail.value);
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    host.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    expect(value).toBe("edit");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
  it("connects a tooltip to its target without replacing the target control", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<button id="help">Help</button><apps-tooltip for="help" delay="0">More information</apps-tooltip>`;
    await Promise.resolve();
    const target = document.querySelector<HTMLButtonElement>("#help")!;
    const tooltip = document.querySelector<HTMLElement>("apps-tooltip")!;
    target.dispatchEvent(new FocusEvent("focus"));
    vi.runAllTimers();
    expect(tooltip.hidden).toBe(false);
    expect(target.getAttribute("aria-describedby")).toBe(tooltip.id);
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(tooltip.hidden).toBe(true);
    vi.useRealTimers();
  });
  it("navigates visible enabled options by identity and clears the active marker on exit", async () => {
    document.body.innerHTML = `<apps-combobox><input><div role="listbox">
      <div role="option" disabled>One</div><div role="option" hidden>Two</div>
      <div role="option" aria-disabled="true">Three</div><div role="option" id="four">Four</div>
      </div></apps-combobox><button>Outside</button>`;
    await Promise.resolve();
    const input = document.querySelector("input")!;
    const outside = document.querySelector("button")!;
    const [one, two, three, four] = document.querySelectorAll<HTMLElement>('[role="option"]');
    const changes = vi.fn();
    document.querySelector("apps-combobox")!.addEventListener("apps-combobox-change", changes);
    const key = (key: string) => input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const id = two.id;
    expect(id).toBeTruthy();
    input.focus();
    input.dispatchEvent(new Event("input"));
    key("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(id);
    expect(two.hasAttribute("data-active")).toBe(true);
    expect(two.getAttribute("aria-selected")).toBe("false");
    one.click();
    three.click();
    two.setAttribute("disabled", "");
    key("Enter");
    expect(changes).not.toHaveBeenCalled();
    two.removeAttribute("disabled");
    key("ArrowDown");
    expect(four.hasAttribute("data-active")).toBe(true);
    expect(two.hasAttribute("data-active")).toBe(false);
    key("ArrowUp");
    key("Enter");
    expect(changes).toHaveBeenCalledOnce();
    expect(two.getAttribute("aria-selected")).toBe("true");
    key("ArrowUp");
    expect(key("Tab")).toBe(true);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(document.querySelector("[data-active]")).toBeNull();
    key("ArrowDown");
    outside.focus();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    key("ArrowDown");
    outside.click();
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });
  it("dismisses a hover tooltip before its pointer-opened menu and skips disabled menu items", async () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = `<apps-menu><button data-apps-menu-trigger>Open</button><div role="menu">
        <button role="menuitem" aria-disabled="true">Locked</button><button role="menuitem" id="help">Help</button>
        <apps-tooltip for="help" delay="0">Details</apps-tooltip></div></apps-menu>`;
      await Promise.resolve();
      const [trigger, locked, help] = document.querySelectorAll("button");
      const tooltip = document.querySelector<HTMLElement>("apps-tooltip")!;
      const escape = () => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      trigger.focus();
      trigger.click();
      locked.click();
      help.dispatchEvent(new Event("pointerenter"));
      vi.runAllTimers();
      expect(tooltip.hidden).toBe(false);
      escape();
      expect(tooltip.hidden).toBe(true);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      escape();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(trigger);
      trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
      expect(document.activeElement).toBe(help);
      document.body.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    } finally {
      vi.useRealTimers();
    }
  });
  it("adds and removes form-participating tags", async () => {
    document.body.innerHTML = `<apps-tag-input name="skills"><div data-apps-tags></div><input aria-label="Skills"></apps-tag-input>`;
    await Promise.resolve();
    const host = document.querySelector<HTMLElement & { values: string[] }>("apps-tag-input")!;
    const input = host.querySelector<HTMLInputElement>('input:not([type="hidden"])')!;
    input.value = "Razor";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(host.values).toEqual(["Razor"]);
    expect(host.querySelector<HTMLInputElement>('input[type="hidden"]')?.name).toBe("skills");
    host.querySelector<HTMLButtonElement>("[data-apps-tag-remove]")!.click();
    expect(host.values).toEqual([]);
  });
  it("toggles expandable native table rows", () => {
    document.body.innerHTML = `<apps-expandable-table><table><tbody><tr><td><button data-row-toggle aria-controls="detail">Details</button></td></tr><tr id="detail" hidden><td>Expanded</td></tr></tbody></table></apps-expandable-table>`;
    const trigger = document.querySelector<HTMLButtonElement>("[data-row-toggle]")!;
    trigger.click();
    expect(document.querySelector<HTMLTableRowElement>("#detail")!.hidden).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });
  it("keeps nested tab selection, focus and change origins independent", async () => {
    document.body.innerHTML = `<apps-tabs id="outer"><button id="one" role="tab" aria-controls="first">One</button>
      <button id="two" role="tab" aria-controls="second">Two</button><section id="first" role="tabpanel">
      <apps-tabs id="inner"><button id="ia" role="tab" aria-controls="pa">A</button>
      <button id="ib" role="tab" aria-controls="pb">B</button><div role="tabpanel" id="pa"></div>
      <div role="tabpanel" id="pb"></div></apps-tabs></section><section id="second" role="tabpanel"></section></apps-tabs>`;
    await Promise.resolve();
    const get = (id: string) => document.getElementById(id)!;
    const origins: string[] = [];
    get("outer").addEventListener("apps-tab-change", e => origins.push((e.target as HTMLElement).id));
    get("ib").click();
    for (const [from, key, to] of [["ib", "Home", "ia"], ["ia", "End", "ib"], ["ib", "ArrowRight", "ia"]]) {
      get(from).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      expect(document.activeElement).toBe(get(to));
      expect(get("one").getAttribute("aria-selected")).toBe("true");
      expect(get("first").hidden).toBe(false);
    }
    get("two").click();
    expect(get("first").hidden).toBe(true);
    get("one").click();
    expect(get("ia").tabIndex).toBe(0);
    expect(get("ib").tabIndex).toBe(-1);
    expect(get("pa").hidden).toBe(false);
    expect(get("pb").hidden).toBe(true);
    expect(origins).toEqual(["inner", "inner", "inner", "inner", "outer", "outer"]);
  });
  it("updates automatic alert roles and leaves badges and explicit roles alone", () => {
    document.body.innerHTML = '<apps-alert tone="info"></apps-alert><apps-badge tone="danger"></apps-badge>';
    const alert = document.querySelector("apps-alert")!;
    expect(alert.getAttribute("role")).toBe("status");
    alert.setAttribute("tone", "danger");
    expect(alert.getAttribute("role")).toBe("alert");
    alert.removeAttribute("tone");
    expect(alert.getAttribute("role")).toBe("status");
    alert.setAttribute("role", "status");
    alert.setAttribute("tone", "danger");
    expect(alert.getAttribute("role")).toBe("status");
    alert.removeAttribute("role");
    expect(alert.getAttribute("role")).toBe("alert");
    alert.setAttribute("tone", "info");
    expect(alert.getAttribute("role")).toBe("status");
    expect(document.querySelector("apps-badge")!.hasAttribute("role")).toBe(false);
  });
  it("sorts whole records while nested tables sort independently", () => {
    document.body.innerHTML = `<apps-sortable-table><apps-expandable-table><table id="records">
      <thead><tr><th data-sort="name">Name</th></tr></thead><tbody>
      <tr id="b"><td>B<button data-row-toggle aria-controls="db"></button></td></tr>
      <tr id="db"><td><apps-sortable-table><table id="nested"><thead><tr><th data-sort="sub">Sub</th></tr></thead>
      <tbody><tr><td>2</td></tr><tr><td>1</td></tr></tbody></table></apps-sortable-table></td></tr>
      <tr id="a"><td>A<button data-row-toggle aria-controls="da"></button></td></tr>
      <tr id="da" hidden><td>Detail</td></tr></tbody></table></apps-expandable-table></apps-sortable-table>`;
    const rows = () => [...document.querySelectorAll("#records > tbody > tr")].map(row => row.id);
    const header = document.querySelector<HTMLElement>("[data-sort=name]")!;
    const changes: unknown[] = [];
    header.closest("apps-sortable-table")!.addEventListener("apps-sort-change", e => changes.push(e.detail));
    header.click();
    expect(rows()).toEqual(["a", "da", "b", "db"]);
    expect(changes).toEqual([{ key: "name", direction: "ascending" }]);
    document.querySelector<HTMLElement>("[data-sort=sub]")!.click();
    expect(rows()).toEqual(["a", "da", "b", "db"]);
    header.click();
    expect(rows()).toEqual(["b", "db", "a", "da"]);
    expect(document.querySelector("#nested tbody")!.textContent).toBe("12");
    expect(document.querySelector("[data-sort=sub]")!.getAttribute("aria-sort")).toBe("ascending");
    for (const id of ["db", "da"]) {
      const detail = document.getElementById(id)!;
      expect(detail.hidden).toBe(id === "da");
      document.querySelector<HTMLElement>('[aria-controls="' + id + '"]')!.click();
      expect(detail.hidden).toBe(id === "db");
    }
  });
  it("keeps chained details with their record and handles a nested toggle once", async () => {
    document.body.innerHTML = `<apps-sortable-table><apps-expandable-table><table>
      <thead><tr><th data-sort="name">Name</th></tr></thead><tbody>
      <tr id="z"><td>Z<button data-row-toggle aria-controls="child"></button></td></tr>
      <tr id="child"><td><button data-row-toggle aria-controls="grandchild"></button></td></tr>
      <tr id="grandchild"><td><apps-expandable-table><table><tbody>
        <tr><td><button id="toggle" data-row-toggle aria-controls="inner"></button></td></tr>
        <tr id="inner" hidden><td>Detail</td></tr>
      </tbody></table></apps-expandable-table></td></tr>
      <tr id="a"><td>A</td></tr></tbody></table></apps-expandable-table></apps-sortable-table>`;
    await Promise.resolve();
    const toggles: unknown[] = [];
    const table = document.querySelector("apps-sortable-table")!;
    table.addEventListener("apps-row-toggle", event => toggles.push(event.detail));
    table.querySelector<HTMLElement>("#toggle")!.click();
    expect(toggles).toEqual([{ id: "inner", expanded: true }]);
    table.querySelector<HTMLElement>("[data-sort]")!.click();
    expect([...table.querySelectorAll("table > tbody > tr")].map(row => row.id)).toEqual(["a", "z", "child", "grandchild", "", "inner"]);
    expect(table.querySelector<HTMLElement>("#inner")!.hidden).toBe(false);
  });
  it("separates editable queries, active options and committed choices", async () => {
    document.body.innerHTML = `<apps-combobox><input><div role="listbox">
      <div role="option" id="a">Alpha</div><div role="option" id="b">Beta</div>
      <div role="option" id="c" data-value="3">Gamma</div></div></apps-combobox>`;
    await Promise.resolve();
    const input = document.querySelector("input")!;
    const key = (key: string) => input.dispatchEvent(new KeyboardEvent("keydown", { key }));
    const edit = (text: string) => { input.value = text; input.dispatchEvent(new Event("input")); };
    const changes: unknown[] = [];
    document.querySelector("apps-combobox")!.addEventListener("apps-combobox-change", e => changes.push(e.detail));
    key("ArrowUp");
    expect(input.getAttribute("aria-activedescendant")).toBe("c");
    expect(input.dataset.value).toBeUndefined();
    const combo = document.querySelector("apps-combobox")!;
    combo.remove();
    document.body.append(combo);
    await Promise.resolve();
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    key("Enter");
    expect(changes).toEqual([]);
    key("ArrowUp");
    key("Enter");
    expect(input.dataset.value).toBe("3");
    edit("a");
    expect(input.dataset.value).toBeUndefined();
    expect(document.querySelector('[aria-selected="true"]')).toBeNull();
    key("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe("a");
    edit("none");
    key("ArrowUp");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    key("Enter");
    key("Escape");
    edit("bet");
    key("ArrowUp");
    key("Enter");
    expect(changes).toEqual([{ value: "3", label: "Gamma" }, { value: "Beta", label: "Beta" }]);
  });
});
