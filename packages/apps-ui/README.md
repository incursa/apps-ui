# @incursa/apps-ui

Framework-independent Apps SDK-inspired UI for HTML, Razor, and MCP Apps.

This workspace stays marked `"private": true` and npm publication is out of scope. Build and pack it with `npm pack -w @incursa/apps-ui` after running `npm run build` at the repository root. Install the resulting tarball from its local path or use the static web assets included in `Incursa.Apps.UI.AspNetCore`.

```html
<link rel="stylesheet" href="/node_modules/@incursa/apps-ui/dist/apps-ui.css">
<script type="module">import "@incursa/apps-ui";</script>

<main class="apps-scope apps-page">
  <article class="apps-card">
    <h2 class="apps-heading">Customer</h2>
    <button class="apps-btn">Save</button>
  </article>
</main>
```

The package exports `setAppsTheme`, `showAppsToast`, and `registerAppsUi`. Custom elements emit standard bubbling `CustomEvent` events: `apps-theme-change`, `apps-tab-change`, and `apps-sort-change`.

Declarative components are available for ordinary HTML:

```html
<apps-button variant="secondary" size="sm" type="submit">Save</apps-button>
<apps-badge tone="success">Ready</apps-badge>
<apps-alert tone="danger">The save failed.</apps-alert>
<apps-card>...</apps-card>
<apps-empty-state>No records found.</apps-empty-state>
```

Interactive composites coordinate semantic light-DOM markup:

```html
<apps-combobox>
  <input aria-label="Region" autocomplete="off">
  <div role="listbox">
    <div role="option" data-value="west">West</div>
    <div role="option" data-value="east">East</div>
  </div>
</apps-combobox>
```

Up and Down highlight combobox options while focus stays on the input. Enter commits the label to the input, stores the value in `data-value` and emits `apps-combobox-change` with `{ value, label }`. A named input submits the label. To submit the value, synchronize a separate hidden field on selection and clear it on input. Tab, focus exit and Escape close the list without committing.

On a menu trigger, Arrow Down, Enter or Space opens the menu and focuses its first enabled item. A click opens it without moving focus to an item. Use Up, Down, Home and End within the menu. Selection emits `apps-menu-select` with `{ value }`. Selection and Escape restore trigger focus. Both menus and comboboxes skip `disabled` and `aria-disabled="true"` items during navigation and selection.

Tooltips connect to native controls using `for="element-id"` and preserve `aria-describedby`. Escape dismisses one layer at a time, including tooltips shown by hover alone.

The package has no React runtime dependency. OpenAI reference provenance is recorded in [`NOTICE`](NOTICE).

The optional `@incursa/apps-ui/markdown` entry adds the sanitized Markdown element and renderer. Use `@incursa/apps-ui/theme` to set the theme from a separately bundled script without registering the custom elements again.

Licensed under Apache-2.0. See the included `LICENSE` and `NOTICE` files.
