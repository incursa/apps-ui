# Developer experience

Incursa Apps UI exposes one design system through three additive authoring surfaces. Applications can mix them on the same page.

## Choose the smallest surface that fits

| Need | Preferred surface |
| --- | --- |
| Exact markup control or no JavaScript | Native HTML with `apps-*` classes |
| Ordinary HTML with declarative component names | Web Components |
| ASP.NET Core MVC or Razor Pages | Tag Helpers for primitives; Web Components for interactive composites |
| Sandboxed MCP App | Razor or HTML using the same surfaces, bundled with the official MCP Apps bridge |

CSS classes remain the stable visual contract. Web Components and Tag Helpers apply those classes; they do not introduce a second theme or styling implementation.

## CSS-first HTML

```html
<article class="apps-card apps-stack">
  <h2 class="apps-heading">Customer</h2>
  <button class="apps-btn" data-variant="secondary" type="submit">Save</button>
</article>
```

Choose this form when the application must work with no client-side script or needs complete control over the element tree.

## Web Components

```html
<apps-card class="apps-stack">
  <h2 class="apps-heading">Customer</h2>
  <apps-button variant="secondary" type="submit">Save</apps-button>
</apps-card>
```

Presentational components use light DOM. `apps-button` creates a real child `<button>`, forwards form and accessibility attributes, delegates programmatic `click()` and `focus()`, and allows normal bubbling events.

Interactive composites coordinate semantic child markup:

```html
<apps-menu>
  <apps-button variant="secondary" data-apps-menu-trigger>Actions</apps-button>
  <div role="menu">
    <button role="menuitem" data-value="edit">Edit</button>
    <button role="menuitem" data-value="archive">Archive</button>
  </div>
</apps-menu>

<script type="module">
  document.querySelector("apps-menu")
    .addEventListener("apps-menu-select", event => console.log(event.detail.value));
</script>
```

## MVC and Razor Pages

Import the Tag Helpers once and register the assets in the shared layout:

```razor
@addTagHelper *, Incursa.Apps.UI.AspNetCore
<apps-ui-assets />
```

Then use component syntax while retaining native server-rendered output:

```razor
<apps-card as="section" class="apps-stack">
  <apps-field as="label">
    <span class="apps-label">Email</span>
    <input asp-for="Email" class="apps-input" />
    <span asp-validation-for="Email" class="apps-validation"></span>
  </apps-field>
  <apps-button type="submit">Save</apps-button>
</apps-card>
```

The resulting HTML contains a `<section>`, `<label>`, native validation elements, and a native submit button. ASP.NET Core model binding and validation are not replaced.

## Events and attributes

Custom elements preserve ordinary HTML attributes and emit bubbling `CustomEvent` instances. The package augments `HTMLElementEventMap` and `DocumentEventMap`, so TypeScript infers each event detail without application-side casts:

```ts
document.querySelector("apps-combobox")
  ?.addEventListener("apps-combobox-change", event => console.log(event.detail.value));
```

| Component | Event | Detail |
| --- | --- | --- |
| `apps-tabs` | `apps-tab-change` | `{ id }` |
| `apps-sortable-table` | `apps-sort-change` | `{ key, direction }` |
| `apps-combobox` | `apps-combobox-change` | `{ value, label }` |
| `apps-menu` | `apps-menu-select` | `{ value }` |
| `apps-tag-input` | `apps-tags-change` | `{ values }` |
| `apps-expandable-table` | `apps-row-toggle` | `{ id, expanded }` |
| `apps-date-range` | `apps-date-range-change` | `{ start, end }` |
| document/toast region | `apps-toast` | `{ message, tone, duration }` |

Use the official MCP Apps browser SDK directly for host lifecycle and tool calls. UI component events are application events and do not wrap or replace the MCP bridge.

## Popovers and transitions

```html
<button class="apps-btn" type="button" popovertarget="details">Details</button>
<div id="details" class="apps-popover apps-transition" data-placement="bottom" data-motion="slide" popover>
  Review the report before Friday.
</div>
```

Use `data-placement="top"` or `"bottom"` for anchor positioning with viewport flipping where supported. The native popover remains usable in browsers with Popover API support alone. Use the standard `popovertargetaction="hide"` attribute on a close button inside the popup. The transition class fades by default and accepts `data-motion="slide"`. It also supports elements controlled with `hidden`. Reduced-motion preferences disable both animations. Use a native `dialog` for modal interactions.

## Native date fields with a shared calendar

```razor
<apps-date-range calendar-label="Choose invoice dates">
  <div class="apps-date-range__fields">
    <label class="apps-field">Start date <input asp-for="StartDate" class="apps-input" type="date" data-apps-range-start /></label>
    <label class="apps-field">End date <input asp-for="EndDate" class="apps-input" type="date" data-apps-range-end /></label>
  </div>
</apps-date-range>
```

Both controls retain their names, form binding, and native validation. The enhancement reports reversed ranges on the end field, which callers should also validate on the server. To show the error inline, include an element with `data-apps-range-error` and associate its ID with the end field using `aria-describedby`. Use the `range-error` attribute to localize the message. Set required, min, max, and step on the inputs. The Gregorian calendar uses a Monday-first grid and localizes date labels using the nearest `lang`. Arrow keys move by day or week, Home and End move within the week, and Page Up and Page Down move by month or by year with Shift. Enter or Space selects a date, and Escape dismisses the calendar. Selecting both endpoints updates the native fields and emits their input and change events. TypeScript callers can assign the element's `value` after upgrade using ISO date strings and listen for `apps-date-range-change` to observe user changes.

## Markdown, code, and media

```ts
import "@incursa/apps-ui/markdown";
const notes = document.querySelector("apps-markdown");
if (notes) notes.source = "**Ready** for review.";
```

Import the optional Markdown module on pages that render Markdown. Razor layouts can use `<apps-ui-assets markdown="true" />`. For inline MCP resources, add the static path to `apps-markdown.js` to `InlineScriptPaths`. Render Razor values with normal HTML encoding. The module renders CommonMark and GitHub-flavored Markdown, preserves raw HTML as text, sanitizes links and attributes, and renders Markdown images as their alternative text without requesting remote images. Use a native `img.apps-image` with alt text and dimensions when images are part of the application.

Style semantic code with `.apps-code-block` and `pre > code`. The optional `apps-code-block` element connects a native `button[data-apps-copy-code]` and a `[data-apps-copy-status]` status region. When clipboard access is unavailable, the component selects the code for manual copying. Apply `.apps-code-keyword`, `.apps-code-string`, and `.apps-code-comment` to any highlighting spans your application provides.

Use `<apps-icon name="info"></apps-icon>` for built-in decorative icons, or supply `label` for a standalone accessible icon. Icon-only buttons should carry the accessible label on the button itself. Native SVG can use the `.apps-icon` class.

Component events bubble to document listeners with the same typed detail. Listen for `apps-toast` on `document` only. The packed declaration check uses strict TypeScript with ES2022 and bundler module resolution.

The native control in `apps-button` and `apps-icon-button` mirrors `aria-labelledby`, `form`, `name`, `value`, `formaction`, `formmethod`, `formenctype`, `formtarget` and `formnovalidate`. Remove submit overrides to inherit the form defaults.

Menus maintain the native trigger’s expanded state and controls across style changes. Tooltips add their IDs alongside author descriptions and remove their references on disconnect.

Each `apps-tabs` manages only its own tabs and panels. Nested changes bubble with the originating tab set as `event.target`.

`apps-alert` defaults to `status` and uses `alert` for danger. Setting `role` overrides this behavior until removed. Badge tone never assigns a live role.

In sortable tables, link each record to its detail row with `data-row-toggle` and `aria-controls` in the same table body. Nested tables sort separately.

Editing a combobox clears its committed value and highlight. ArrowUp starts at the last visible option, ArrowDown at the first. Enter commits the highlighted choice.
