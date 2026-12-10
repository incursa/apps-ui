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

export type AppsDateRange = { start: string; end: string };

const dayInMs = 86_400_000;
const firstDate = "0001-01-01";
const lastDate = "9999-12-31";
let calendarCount = 0;

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function today(): string {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

function dateOf(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

function monthStart(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

function shiftMonth(value: string, amount: number): string {
  const month = dateOf(monthStart(value));
  month.setUTCMonth(month.getUTCMonth() + amount);
  if (month.getUTCFullYear() < 1) return firstDate;
  if (month.getUTCFullYear() > 9999) return lastDate;
  const endOfMonth = new Date(month);
  endOfMonth.setUTCMonth(endOfMonth.getUTCMonth() + 1, 0);
  month.setUTCDate(Math.min(Number(value.slice(-2)), endOfMonth.getUTCDate()));
  return isoDay(month);
}

function shiftDay(value: string, amount: number): string {
  const date = new Date(dateOf(value).getTime() + amount * dayInMs);
  if (date.getUTCFullYear() < 1) return firstDate;
  if (date.getUTCFullYear() > 9999) return lastDate;
  return isoDay(date);
}

function makeButton(label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  return button;
}

function acceptsDate(input: HTMLInputElement, day: string): boolean {
  const probe = input.cloneNode(false) as HTMLInputElement;
  probe.value = day;
  return day === probe.value && !probe.validity.rangeUnderflow && !probe.validity.rangeOverflow && !probe.validity.stepMismatch;
}

export class AppsDateRangeElement extends HTMLElement {
  private start?: HTMLInputElement;
  private end?: HTMLInputElement;
  private signal?: AbortController;
  private overlay?: HTMLElement;
  private trigger?: HTMLButtonElement;
  private previous?: HTMLButtonElement;
  private next?: HTMLButtonElement;
  private caption?: HTMLElement;
  private body?: HTMLTableSectionElement;
  private hint?: HTMLElement;
  private errorMessage?: HTMLElement;
  private dateFormat?: Intl.DateTimeFormat;
  private monthFormat?: Intl.DateTimeFormat;
  private active = today();
  private pending = "";
  private rangeError = "";
  private applyingCalendar = false;

  connectedCallback(): void {
    this.classList.add("apps-date-range");
    queueMicrotask(() => {
      if (this.isConnected && !this.signal) this.initialize();
    });
  }

  disconnectedCallback(): void {
    this.signal?.abort();
    this.signal = undefined;
    this.clearRangeError();
    this.overlay?.remove();
    this.trigger?.remove();
    this.overlay = undefined;
    this.trigger = undefined;
  }

  get value(): AppsDateRange {
    return { start: this.start?.value ?? "", end: this.end?.value ?? "" };
  }

  set value(range: AppsDateRange) {
    if (!this.start || !this.end) return;
    this.start.value = range.start;
    this.end.value = range.end;
    this.validate();
  }

  private initialize(): void {
    const start = this.querySelector<HTMLInputElement>('input[type="date"][data-apps-range-start]');
    const end = this.querySelector<HTMLInputElement>('input[type="date"][data-apps-range-end]');
    if (!start || !end) return;
    this.start = start;
    this.end = end;
    this.errorMessage = this.querySelector<HTMLElement>("[data-apps-range-error]") ?? undefined;
    this.signal = new AbortController();
    const options = { signal: this.signal.signal };
    this.addEventListener("input", this.onInput, options);
    this.addEventListener("change", this.onChange, options);
    for (const form of new Set([start.form, end.form])) {
      form?.addEventListener("reset", () => queueMicrotask(() => this.validate()), options);
    }
    this.validate();
    if (typeof HTMLElement.prototype.showPopover === "function") this.createCalendar(options);
  }

  private clearRangeError(): void {
    if (this.rangeError && this.end?.validationMessage === this.rangeError) this.end.setCustomValidity("");
    this.updateRangeError("");
  }

  private updateRangeError(message: string): void {
    this.rangeError = message;
    this.toggleAttribute("data-invalid", Boolean(message));
    if (this.errorMessage) this.errorMessage.textContent = message;
  }

  private validate(): void {
    if (!this.start || !this.end) return;
    if (!this.end.willValidate) {
      if (this.rangeError) this.end.setCustomValidity("");
      this.updateRangeError("");
      return;
    }
    if (this.end.validity.customError && this.end.validationMessage !== this.rangeError) {
      this.updateRangeError("");
      return;
    }
    const message = this.end.valueAsNumber < this.start.valueAsNumber
      ? this.getAttribute("range-error") || "End date must be on or after the start date."
      : "";
    if (message === this.rangeError && this.end.validity.customError === Boolean(message)) return;
    this.end.setCustomValidity(message);
    this.updateRangeError(message);
  }

  private onInput = (event: Event): void => {
    if (event.target === this.start || event.target === this.end) this.validate();
  };

  private onChange = (event: Event): void => {
    if (!this.applyingCalendar && (event.target === this.start || event.target === this.end)) this.notify();
  };

  private notify(): void {
    this.dispatchEvent(new CustomEvent<AppsDateRange>("apps-date-range-change", { bubbles: true, detail: this.value }));
  }

  private createCalendar(options: AddEventListenerOptions): void {
    const locale = this.closest<HTMLElement>("[lang]")?.lang || undefined;
    this.dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC", calendar: "gregory" });
    this.monthFormat = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC", calendar: "gregory" });
    const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
    const id = `apps-calendar-${++calendarCount}`;
    const label = this.getAttribute("calendar-label") || "Choose date range";

    const trigger = this.trigger = makeButton(label);
    trigger.className = "apps-btn apps-date-range__trigger";
    trigger.dataset.variant = "secondary";
    trigger.setAttribute("popovertarget", id);
    trigger.setAttribute("aria-haspopup", "dialog");
    const panel = this.overlay = document.createElement("div");
    panel.id = id;
    panel.className = "apps-popover apps-calendar";
    panel.dataset.placement = "bottom";
    panel.setAttribute("popover", "auto");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", label);

    const header = document.createElement("div");
    header.className = "apps-calendar__header";
    this.previous = makeButton("‹");
    this.next = makeButton("›");
    this.previous.setAttribute("aria-label", "Previous month");
    this.next.setAttribute("aria-label", "Next month");
    this.caption = document.createElement("strong");
    this.caption.id = `${id}-month`;
    this.caption.setAttribute("aria-live", "polite");
    header.append(this.previous, this.caption, this.next);
    const table = document.createElement("table");
    table.setAttribute("role", "grid");
    table.setAttribute("aria-labelledby", this.caption.id);
    const weekdays = table.createTHead().insertRow();
    for (let offset = 0; offset < 7; offset++) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = weekdayFormat.format(new Date(Date.UTC(2024, 0, 1 + offset)));
      weekdays.append(cell);
    }
    this.body = table.createTBody();
    this.hint = document.createElement("p");
    this.hint.className = "apps-hint";
    this.hint.setAttribute("aria-live", "polite");
    panel.append(header, table, this.hint);
    this.append(trigger, panel);

    const syncDisabled = (): void => {
      trigger.disabled = [this.start!, this.end!].some(input => input.disabled || input.readOnly);
      if (trigger.disabled && panel.matches(":popover-open")) panel.hidePopover();
      this.validate();
    };
    const observer = new MutationObserver(syncDisabled);
    for (const input of [this.start!, this.end!]) {
      observer.observe(input, { attributes: true, attributeFilter: ["disabled", "readonly"] });
    }
    options.signal?.addEventListener("abort", () => observer.disconnect(), { once: true });
    syncDisabled();

    panel.addEventListener("beforetoggle", (event: Event) => {
      if ((event as ToggleEvent).newState !== "open") return;
      this.pending = "";
      const selectedDate = this.value.start || this.value.end;
      this.active = /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? selectedDate : today();
      this.render();
    }, options);
    panel.addEventListener("toggle", (event: Event) => {
      if ((event as ToggleEvent).newState === "open") this.focusDay();
    }, options);
    this.previous.addEventListener("click", () => this.navigate(shiftMonth(this.active, -1)), options);
    this.next.addEventListener("click", () => this.navigate(shiftMonth(this.active, 1)), options);
    table.addEventListener("keydown", this.onCalendarKey, options);
    table.addEventListener("click", (event) => {
      const date = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-date]");
      if (date && date.getAttribute("aria-disabled") !== "true") this.select(date.dataset.date!);
    }, options);
  }

  private render(): void {
    const first = monthStart(this.active);
    this.caption!.textContent = this.monthFormat!.format(dateOf(first));
    this.previous!.disabled = first === firstDate;
    this.next!.disabled = first === monthStart(lastDate);
    this.hint!.textContent = this.pending ? "Select the other date." : "Select the first date of the range.";
    this.body!.replaceChildren();
    const offset = (dateOf(first).getUTCDay() + 6) % 7;
    const followingMonth = monthStart(shiftMonth(first, 1));
    const endOfMonth = first === followingMonth ? lastDate : shiftDay(followingMonth, -1);
    const length = Number(endOfMonth.slice(-2));
    const { start, end } = this.value;
    const currentDay = today();

    for (let index = 0; index < Math.ceil((offset + length) / 7) * 7; index++) {
      const row = index % 7 === 0 ? this.body!.insertRow() : this.body!.rows[this.body!.rows.length - 1];
      const cell = row.insertCell();
      const dayNumber = index - offset + 1;
      if (dayNumber < 1 || dayNumber > length) continue;
      const date = shiftDay(first, dayNumber - 1);
      const button = makeButton(String(dayNumber));
      button.dataset.date = date;
      button.tabIndex = date === this.active ? 0 : -1;
      button.setAttribute("aria-label", this.dateFormat!.format(dateOf(date)));
      const selected = this.pending ? date === this.pending : date === start || date === end;
      cell.setAttribute("aria-selected", String(selected));
      if (!this.pending && start && end && date > start && date < end) cell.dataset.inRange = "";
      if (date === currentDay) button.setAttribute("aria-current", "date");
      if (!this.canSelect(date)) button.setAttribute("aria-disabled", "true");
      cell.append(button);
    }
  }

  private canSelect(day: string): boolean {
    if (!this.pending) return acceptsDate(this.start!, day) || acceptsDate(this.end!, day);
    const [start, end] = [this.pending, day].sort();
    return acceptsDate(this.start!, start) && acceptsDate(this.end!, end);
  }

  private select(date: string): void {
    if (!this.pending) {
      this.pending = date;
      this.navigate(date, true);
      return;
    }
    const previous = this.value;
    const [start, end] = [this.pending, date].sort();
    this.value = { start, end };
    this.pending = "";
    this.overlay!.hidePopover();
    this.trigger!.focus();
    this.applyingCalendar = true;
    try {
      for (const [input, changed] of [[this.start!, start !== previous.start], [this.end!, end !== previous.end]] as const) {
        if (!changed) continue;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    } finally {
      this.applyingCalendar = false;
    }
    this.notify();
  }

  private navigate(date: string, focus = false): void {
    this.active = date;
    this.render();
    if (focus) this.focusDay();
  }

  private focusDay(): void {
    this.body?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus({ preventScroll: true });
  }

  private onCalendarKey = (event: KeyboardEvent): void => {
    if (!(event.target as HTMLElement).matches("button[data-date]") || event.altKey || event.ctrlKey || event.metaKey) return;
    const mondayOffset = (dateOf(this.active).getUTCDay() + 6) % 7;
    let next: string;
    switch (event.key) {
      case "ArrowLeft": next = shiftDay(this.active, -1); break;
      case "ArrowRight": next = shiftDay(this.active, 1); break;
      case "ArrowUp": next = shiftDay(this.active, -7); break;
      case "ArrowDown": next = shiftDay(this.active, 7); break;
      case "Home": next = shiftDay(this.active, -mondayOffset); break;
      case "End": next = shiftDay(this.active, 6 - mondayOffset); break;
      case "PageUp": next = shiftMonth(this.active, event.shiftKey ? -12 : -1); break;
      case "PageDown": next = shiftMonth(this.active, event.shiftKey ? 12 : 1); break;
      default: return;
    }
    event.preventDefault();
    this.navigate(next, true);
  };
}
