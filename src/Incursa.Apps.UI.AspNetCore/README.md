# Incursa Apps UI for ASP.NET Core

Build MVC views and Razor Pages with native buttons, fields, alerts, cards and badges. The Razor Class Library includes the CSS and Web Components for interactive controls. You can also serve a Razor view as an MCP App resource.

The package targets **.NET 8 and .NET 10** and uses the ASP.NET Core shared framework. The browser assets ship with the package. You can use them without installing npm or React.

## Add a styled form

Install the package in an ASP.NET Core web project.

```sh
dotnet add package Incursa.Apps.UI.AspNetCore
```

In `Program.cs`, register Apps UI alongside MVC before `builder.Build()`. For Razor Pages, use `AddRazorPages()` in place of `AddControllersWithViews()`.

```csharp
using Incursa.Apps.UI.AspNetCore;

builder.Services.AddControllersWithViews();
builder.Services.AddIncursaAppsUi();
```

Keep static assets enabled through `app.UseStaticFiles()` or the static asset endpoints in your web template. Add the following line to `Views/_ViewImports.cshtml` or `Pages/_ViewImports.cshtml`.

```razor
@addTagHelper *, Incursa.Apps.UI.AspNetCore
```

Place `<apps-ui-assets />` once in the `<head>` of the shared layout. In a view or page, wrap the content in `apps-scope` to apply the scoped styles.

```razor
<form method="get" class="apps-scope apps-stack">
    <apps-field as="label">
        <span class="apps-label">Search customers</span>
        <input class="apps-input" type="search" name="query" />
    </apps-field>
    <apps-button type="submit">Search</apps-button>
</form>
```

The Tag Helpers render a native label and submit button. Submitting the form sends `query` to the current page even with JavaScript disabled. Use `<apps-ui-assets markdown="true" />` when a view also renders `<apps-markdown>`.

If the form is unstyled, check that the rendered page links to `/_content/Incursa.Apps.UI.AspNetCore/apps-ui/apps-ui.css` and that the request returns CSS. Local assets use content hashes by default. Set `AppsUiOptions.Version` only for an externally managed immutable asset version.

## Render a Razor view in an MCP App

For an HTTP server, also install `ModelContextProtocol.AspNetCore` at the version matching the MCP SDK dependency. Import `ModelContextProtocol.Extensions.Apps` alongside `Incursa.Apps.UI.AspNetCore`. Register this resource after the MVC and Apps UI services and before building the application.

```csharp
builder.Services.AddMcpServer()
    .WithHttpTransport(options => options.Stateless = true)
    .WithMcpApps()
    .WithRazorMcpApp(new()
    {
        Uri = "ui://my-app/dashboard",
        Name = "dashboard-ui",
        ViewName = "/Views/Mcp/Dashboard.cshtml",
        Title = "Dashboard",
    });
```

Map the endpoint with `app.MapMcp("/mcp")` before `app.Run()`. Create the view with `@{ Layout = null; }` because the renderer supplies the document shell. The SDK marks MCP Apps APIs as experimental (`MCPEXP003`).

Inline mode embeds the packaged stylesheet and UI module. Supply the application's browser bridge through `InlineScriptPaths` and keep credentials out of resource HTML. The host application owns authentication and authorization. For hosts that permit linked assets, `RazorMcpAppAssetMode.Linked` uses the same base path, version and inclusion settings as the layout helper.

## Examples and support

- [Component examples and events](https://github.com/incursa/apps-ui/blob/main/docs/developer-experience.md)
- [MCP integration guide](https://github.com/incursa/apps-ui/blob/main/docs/mcp-integration.md) and [working showcase](https://github.com/incursa/apps-ui/tree/main/samples/Incursa.Apps.UI.Showcase)
- [Local package verification](https://github.com/incursa/apps-ui/blob/main/docs/package-consumption.md)
- [Report an issue](https://github.com/incursa/apps-ui/issues) or [report a security concern privately](https://github.com/incursa/apps-ui/blob/main/SECURITY.md)

Incursa Apps UI is [Apache-2.0 licensed](https://github.com/incursa/apps-ui/blob/main/LICENSE). The package includes `LICENSE`, `NOTICE` and the third-party license texts alongside the Markdown bundle.
