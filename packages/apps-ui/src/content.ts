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

const iconPaths = {
  calendar: "M4 6h16v14H4z M4 10h16 M8 4v4 M16 4v4",
  check: "m5 12 4 4L19 6",
  "chevron-down": "m6 9 6 6 6-6",
  "chevron-left": "m15 6-6 6 6 6",
  "chevron-right": "m9 6 6 6-6 6",
  close: "m6 6 12 12 M18 6 6 18",
  copy: "M8 8h12v12H8z M16 8V4H4v12h4",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 11v6 M12 7h.01",
  warning: "m12 3 10 17H2z M12 9v4 M12 16h.01",
} as const;

export type AppsIconName = keyof typeof iconPaths;

export class AppsIconElement extends HTMLElement {
  static observedAttributes = ["name", "label"];

  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { if (this.isConnected) this.render(); }

  private render(): void {
    const name = this.getAttribute("name");
    if (!name || !Object.hasOwn(iconPaths, name)) {
      this.replaceChildren();
      return;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("focusable", "false");
    const label = this.getAttribute("label");
    if (label) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", label);
    } else {
      svg.setAttribute("aria-hidden", "true");
    }
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", iconPaths[name as AppsIconName]);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.75");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    this.replaceChildren(svg);
  }
}

export class AppsCodeBlockElement extends HTMLElement {
  connectedCallback(): void {
    this.classList.add("apps-code-block");
    this.addEventListener("click", this.copy);
  }

  disconnectedCallback(): void {
    this.removeEventListener("click", this.copy);
  }

  private copy = async (event: Event): Promise<void> => {
    const button = (event.target as Element).closest("button[data-apps-copy-code]");
    if (!button || !this.contains(button)) return;
    const code = this.querySelector("pre > code");
    const status = this.querySelector("[data-apps-copy-status]");
    if (!code || !status) return;
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(code.textContent ?? "");
      status.textContent = "Code copied.";
    } catch {
      const selection = window.getSelection();
      if (selection) selection.selectAllChildren(code);
      status.textContent = selection && !selection.isCollapsed
        ? "Code selected. Use your copy shortcut."
        : "Clipboard unavailable. Select the code to copy it.";
    }
  };
}
