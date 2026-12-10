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

import DOMPurify from "dompurify";
import { Marked, Renderer } from "marked";

function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const renderer = new Renderer();
renderer.html = ({ text }) => escapeText(text);
renderer.image = ({ text }) => escapeText(text);
const markdown = new Marked({ renderer });

/**
 * Render CommonMark and GFM as a sanitized fragment. Raw HTML stays text;
 * Markdown image syntax renders its alternative text without fetching a URL.
 */
export function renderAppsMarkdown(source: string): DocumentFragment {
  const html = markdown.parse(source, { async: false });
  const fragment = DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ["a", "blockquote", "br", "code", "del", "em", "h1", "h2", "h3", "h4", "h5", "h6",
      "hr", "input", "li", "ol", "p", "pre", "strong", "table", "tbody", "td", "th", "thead", "tr", "ul"],
    ALLOWED_ATTR: ["checked", "class", "disabled", "href", "start", "title", "type"],
    ALLOW_DATA_ATTR: false,
  });
  if (fragment) return fragment;
  const fallback = document.createDocumentFragment();
  fallback.append(source);
  return fallback;
}

export class AppsMarkdownElement extends HTMLElement {
  private text?: string;

  get source(): string { return this.text ?? this.textContent ?? ""; }
  set source(value: string) {
    this.text = value;
    if (this.isConnected) this.render();
  }

  connectedCallback(): void {
    this.classList.add("apps-prose");
    queueMicrotask(() => { if (this.isConnected) this.render(); });
  }

  private render(): void {
    this.text ??= this.textContent ?? "";
    this.replaceChildren(renderAppsMarkdown(this.text));
  }
}

export function registerAppsMarkdown(): void {
  if (!customElements.get("apps-markdown")) customElements.define("apps-markdown", AppsMarkdownElement);
}

registerAppsMarkdown();

declare global {
  interface HTMLElementTagNameMap { "apps-markdown": AppsMarkdownElement; }
}
