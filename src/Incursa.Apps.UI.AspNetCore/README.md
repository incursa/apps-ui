# Incursa.Apps.UI.AspNetCore

This Razor Class Library exposes the `@incursa/apps-ui` browser assets as static web assets, adds small Tag Helpers for common markup, and renders ordinary MVC/Razor views as MCP App HTML resources.

Register services and assets:

```csharp
builder.Services.AddControllersWithViews();
builder.Services.AddIncursaAppsUi();
```

```razor
@addTagHelper *, Incursa.Apps.UI.AspNetCore
<apps-ui-assets />
<apps-button type="submit">Save</apps-button>
```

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
