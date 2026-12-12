# Incursa.Apps.UI.AspNetCore

This Razor Class Library exposes the `@incursa/apps-ui` browser assets as static web assets, adds small Tag Helpers for common markup, and renders ordinary MVC/Razor views as MCP App HTML resources.

Install a released version from nuget.org.

```sh
dotnet add package Incursa.Apps.UI.AspNetCore
```

To consume a build from source, pack the library and restore the `.nupkg` from a local package source.

Register services and assets:

```csharp
builder.Services.AddControllersWithViews();
builder.Services.AddIncursaAppsUi();
```

```razor
@addTagHelper *, Incursa.Apps.UI.AspNetCore
<apps-ui-assets />
<apps-button type="submit">Save</apps-button>
<apps-icon-button label="More actions">...</apps-icon-button>
<apps-card as="section">...</apps-card>
<apps-alert tone="success">Saved.</apps-alert>
```

Tag Helpers are provided for `apps-button`, `apps-icon-button`, `apps-badge`, `apps-card`, `apps-alert`, `apps-field`, and `apps-empty-state`. They render native `<button>`, `<span>`, `<div>`, `<label>`, `<fieldset>`, `<section>`, or `<article>` elements rather than requiring a client-side Razor runtime. Interactive Web Components such as `apps-tabs`, `apps-combobox`, `apps-menu`, and `apps-tooltip` remain in the output and progressively enhance their semantic child markup.

`<apps-ui-assets />` appends content hashes by default. Set `AppsUiOptions.Version` only when an external deployment pipeline provides an immutable asset version.

Register a Razor-rendered MCP App with the official MCP Apps extension:

```csharp
builder.Services.AddMcpServer()
    .WithHttpTransport()
    .WithMcpApps()
    .WithRazorMcpApp(new()
    {
        Uri = "ui://my-app/dashboard",
        Name = "dashboard-ui",
        ViewName = "/Views/Mcp/Dashboard.cshtml",
        Title = "Dashboard",
    });
```

The renderer does not add authentication data, cookies, or credentials to generated HTML. Host bridge code remains the application’s responsibility and should use the official MCP Apps browser SDK directly.

Licensed under Apache-2.0. See the included `LICENSE` and `NOTICE` files.

## Linked MCP resources

`RazorMcpAppAssetMode.Linked` uses the same encoded `AssetBasePath`, `IncludeStyles` and `IncludeScript` settings as `<apps-ui-assets>`. Set `Version` to override the local file hash. Inline mode reads local assets directly and includes both bundles regardless of the linked inclusion switches.
