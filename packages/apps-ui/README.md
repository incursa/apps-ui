# @incursa/apps-ui

Framework-independent Apps SDK-inspired UI for HTML, Razor, and MCP Apps.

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

The package has no React runtime dependency. OpenAI reference provenance is recorded in [`NOTICE`](NOTICE).
