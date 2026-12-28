# Architecture

## Boundaries

`@incursa/apps-ui` owns visual tokens, framework-independent CSS, and browser behavior. It has no MCP, OpenAI host, ASP.NET Core, React, or business-domain dependency.

`Incursa.Apps.UI.AspNetCore` provides static web assets, small Tag Helpers, view-to-string rendering, and resource registration against the official `ModelContextProtocol.Extensions.Apps` package. It does not introduce another MCP abstraction layer.

The showcase owns synthetic data, browser API routes, MCP tools, the official browser bridge, and deployment examples. The showcase uses the standard MCP Apps bridge. Any future OpenAI-specific integration belongs at the application boundary through `incursa/openai-mcp-dotnet`. Neither the showcase nor the visual package currently consumes those extensions.

## Surface selection

Use native HTML when the browser already supplies semantics, form participation, accessibility, and keyboard behavior. Apply `apps-*` classes for presentation.

Use custom elements when multiple native elements need coordinated state or ordinary HTML benefits from a declarative component name. The runtime coordinates tabs, sorting, dialog triggers, toasts, menus, comboboxes, tooltips, and theme state. Declarative button components create a native light-DOM button rather than simulating control behavior. Custom elements do not use shadow DOM, so Razor markup, forms, labels, validation, and application CSS remain transparent.

Use Tag Helpers for concise server-rendered markup where the underlying element remains obvious. Buttons, icon buttons, badges, cards, alerts, fields, and empty states render native elements on the server. This is the preferred component syntax for MVC and Razor Pages because it requires no client runtime for presentational primitives.

Use Razor views for server-generated MCP resources when HTML depends on server-side composition. Inline the bundled assets for the sandboxed resource. Linked standalone assets use versioned URLs. Use linked assets only for standalone browser pages or a host that explicitly permits the configured resource origin.

## CSS and isolation

Use `.apps-scope` on a container or the document body to opt into the base font, colors, box sizing, descendant focus outlines and reduced-motion scrolling reset. The stylesheet also defines `--apps-*` tokens and `color-scheme` on `:root` and `[data-theme]`. Prefixed component classes and custom element selectors work anywhere in the document. Application CSS can still affect these light-DOM elements.

Theme selection uses `data-theme="light|dark"` and CSS `light-dark()`. Host adapters may call `setAppsTheme()` when host context changes. The browser package does not assume a particular host API.

## MCP resource generation

The default resource mode is dynamic Razor rendering with inline CSS and JavaScript. It supports request-independent deterministic views and service-injected synthetic/current data. Build-time generation is appropriate for static galleries and documentation, but dynamic generation remains necessary for server-composed views. Both modes can use the same markup; a future build task may persist renderer output without changing the component contract.

Do not embed credentials, bearer tokens, cookies, user-specific secrets, authentication redirects, or ordinary form-action assumptions in a resource. Tool calls and result refresh use the official MCP Apps bridge.
