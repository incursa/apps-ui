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
| document/toast region | `apps-toast` | `{ message, tone, duration }` |

Use the official MCP Apps browser SDK directly for host lifecycle and tool calls. UI component events are application events and do not wrap or replace the MCP bridge.
