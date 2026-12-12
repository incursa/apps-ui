<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./samples/Incursa.Apps.UI.Showcase/wwwroot/brand/incursa-white.svg">
  <img src="./samples/Incursa.Apps.UI.Showcase/wwwroot/brand/incursa-primary.svg" alt="Incursa" width="280">
</picture>

# Incursa Apps UI

Incursa Apps UI is a framework-independent design-system implementation for ordinary HTML, Razor Pages, MVC views, and sandboxed MCP Apps. It provides a browser package (`@incursa/apps-ui`), a Razor Class Library (`Incursa.Apps.UI.AspNetCore`), and a working ASP.NET Core showcase/MCP server.

The browser package has no React dependency. Semantic HTML is the public surface; small standards-based custom elements progressively enhance tabs, sortable tables, dialog triggers, toast notifications, and theme integration. The visual reference is OpenAI Apps SDK UI, with pinned MIT attribution in [`packages/apps-ui/NOTICE`](packages/apps-ui/NOTICE).

## Repository map

- [`packages/apps-ui`](packages/apps-ui): CSS tokens, component classes, TypeScript APIs, and custom elements.
- [`src/Incursa.Apps.UI.AspNetCore`](src/Incursa.Apps.UI.AspNetCore): static web assets, Tag Helpers, Razor-to-HTML rendering, and official MCP Apps resource registration.
- [`samples/Incursa.Apps.UI.Showcase`](samples/Incursa.Apps.UI.Showcase): component gallery, synthetic customer/project/task/invoice application, and MCP server.
- [`plugin`](plugin): portable plugin metadata and example skill.
- [`docs`](docs): architecture, coverage, upstream pins, MCP integration, and deployment guidance.
- [Package consumption](docs/package-consumption.md) covers nuget.org installation, local artifacts, and package verification.

## Installation

Install the [Razor Class Library from nuget.org](https://www.nuget.org/packages/Incursa.Apps.UI.AspNetCore) in an ASP.NET Core project targeting .NET 8 or .NET 10. Follow the [MVC and Razor Pages setup guide](src/Incursa.Apps.UI.AspNetCore/README.md) to render a styled form using the bundled assets. See [release identity and provenance](docs/publication-readiness.md#release-identity-and-provenance).

```sh
dotnet add package Incursa.Apps.UI.AspNetCore
```

For unreleased changes, build and pack from source and restore the NuGet package from a local folder. The `@incursa/apps-ui` workspace stays marked `"private": true`. Use the tarball created by `npm pack` or the Razor library's static web assets. [Package consumption guide](docs/package-consumption.md)

## Quick start

Use Node.js 22.12 or later (including Node.js 24) and the .NET 10 SDK to build and run the repository checks.

```sh
npm ci
npm run verify
dotnet restore Incursa.Apps.UI.slnx
dotnet build Incursa.Apps.UI.slnx -c Release --no-restore
npx playwright install chromium
npm run test:browser
dotnet test Incursa.Apps.UI.slnx -c Release --no-build
```

Run the showcase.

```sh
dotnet run --project samples/Incursa.Apps.UI.Showcase -f net10.0
```

On the dashboard, search and sort customers, create or edit a record, update a project task, and review invoices. Open the same customer workflow in an MCP host with `open_business_dashboard`. The embedded form uses the MCP tools for reads and writes. Both hosts use the same in-memory synthetic data, which resets when the showcase restarts or when an operator confirms **Reset demo data**.

The public surface has three equivalent layers:

- `apps-*` CSS classes for direct control and JavaScript-free markup.
- Web Components for declarative ordinary HTML and interactive composites.
- Razor Tag Helpers that render native semantic HTML for MVC and Razor Pages.

In Razor, import the Tag Helpers and register the assets once in the layout:

```razor
@addTagHelper *, Incursa.Apps.UI.AspNetCore
<apps-ui-assets />

<section class="apps-card">
  <h2 class="apps-heading">Customer</h2>
  <apps-button type="submit">Save</apps-button>
</section>
```

Ordinary HTML can use the same declarative names after importing the browser package:

```html
<apps-card>
  <h2 class="apps-heading">Customer</h2>
  <apps-button variant="secondary" type="submit">Save</apps-button>
</apps-card>
```

The button component upgrades to a real light-DOM `<button>`, preserving form submission, focus, attributes, and bubbling events. Interactive composites use standard DOM events rather than a component framework. Use the equivalent `.apps-card` and `.apps-btn` classes when the page must remain fully functional without JavaScript.

## Serve a Razor view as an MCP App

The showcase registers Razor views as `text/html;profile=mcp-app` resources through `ModelContextProtocol.Extensions.Apps` 2.4.1. CSS, the UI runtime, and the official MCP Apps browser bridge bundle are inlined into the resource document by default, so sandbox rendering does not depend on ordinary site navigation or session cookies.

For HTTP hosting, add the matching `ModelContextProtocol.AspNetCore` package, supply your browser bridge at `wwwroot/js/my-mcp-app.js`, and map `app.MapMcp("/mcp")` before starting the application.

```csharp
using Incursa.Apps.UI.AspNetCore;
using ModelContextProtocol.Extensions.Apps;

builder.Services.AddControllersWithViews();
builder.Services.AddIncursaAppsUi();

builder.Services.AddMcpServer()
    .WithHttpTransport(options => options.Stateless = true)
    .WithMcpApps()
    .WithRazorMcpApp(new()
    {
        Uri = "ui://my-app/dashboard",
        Name = "dashboard-ui",
        ViewName = "/Views/Mcp/Dashboard.cshtml",
        Title = "Dashboard",
        InlineScriptPaths = ["/js/my-mcp-app.js"],
    });
```

Use the official `@modelcontextprotocol/ext-apps` `App` class in the application script. This repository does not wrap the entire browser SDK.

See [Browser bridge compatibility](docs/browser-compatibility.md) for npm SDK pins, the portable plugin ZIP preflight, and manual host acceptance.

## Design choices

- Use native HTML for buttons, inputs, tables, details, progress, range, date, select, checkbox, radio, and dialog surfaces.
- Use CSS classes when behavior is already native.
- Use custom elements only to coordinate state, focus, keyboard navigation, sorting, or lifecycle behavior.
- Use Razor Tag Helpers where they remove repetitive attributes without hiding HTML semantics.
- Use official MCP Apps and Incursa OpenAI MCP extensions directly for host/protocol features.
- Keep reusable UI independent of customer, ERP, and authentication domains.

See [`docs/developer-experience.md`](docs/developer-experience.md), [`docs/architecture.md`](docs/architecture.md), [`docs/component-coverage.md`](docs/component-coverage.md), and [`docs/deployment.md`](docs/deployment.md).

## Protocol and host support

**Implemented and tested locally.** The showcase implements MCP tool and resource shapes for Razor-rendered App resources. .NET tests exercise rendering, static assets, and resource registration. Chromium tests exercise the standalone showcase and the App bridge against a simulated host, including keyboard behavior, responsive layouts, and axe accessibility checks. CI also checks Windows visual baselines, package creation, and bundle budgets.

**Unverified in live hosts.** Rendering, OAuth, and host-specific behavior such as sidebar, mention, or expanded display modes in ChatGPT, Claude, and other MCP hosts require live testing. Hosted deployment and OAuth readiness depend on the hosting application and its configuration. [Deployment guide](docs/deployment.md)

## Contributing and release preparation

See [Contributing](CONTRIBUTING.md) for development checks and pull requests, and [Security](SECURITY.md) for private vulnerability reporting. The owner controls package, plugin, and deployment publication. [Publication readiness checklist](docs/publication-readiness.md)

## License

Incursa Apps UI is licensed under Apache-2.0. See [LICENSE](LICENSE), [NOTICE](NOTICE), and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
