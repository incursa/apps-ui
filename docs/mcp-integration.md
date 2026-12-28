# MCP App integration

## Register tools and resources

Register tools before calling `WithMcpApps()` so the SDK can apply their `[McpAppUi(ResourceUri = "ui://...")]` attributes. Register the corresponding Razor resources after that.

```csharp
builder.Services.AddMcpServer()
    .WithHttpTransport(options => options.Stateless = true)
    .WithTools<ShowcaseTools>()
    .WithMcpApps()
    .WithRazorMcpApp(new()
    {
        Uri = "ui://incursa-apps-ui/dashboard",
        Name = "incursa-apps-dashboard-ui",
        ViewName = "/Views/Mcp/Dashboard.cshtml",
        InlineScriptPaths = ["/js/showcase.js"],
    });
```

The showcase registers the gallery with a second `WithRazorMcpApp` call. In `tools/list`, `_meta.ui.resourceUri` links `open_component_gallery` to the gallery and `open_business_dashboard`, `list_demo_customers` and `save_demo_customer` to the dashboard.

Each fixed resource in `resources/list` and each returned `TextResourceContents` in `resources/read` carries the MIME type `text/html;profile=mcp-app` and its own `_meta.ui`. Read the latter at `result.contents[0]._meta.ui`. The defaults request a border and declare empty origin lists.

```json
{
  "prefersBorder": true,
  "csp": { "connectDomains": [], "resourceDomains": [] }
}
```

Set `ConnectDomains` for required network origins and `ResourceDomains` for external images, fonts and assets. Keep both empty for self-contained resources. These declarations describe the resource’s needs. The host decides which requests to permit, how to sandbox the frame and whether to honor `PrefersBorder`.

Each read creates a fresh service scope and reuses the configured model. Inline rendering embeds the UI stylesheet, module and any ordered `InlineScriptPaths`. Linked mode uses the configured core asset URLs. Supply the bridge and optional Markdown module separately in linked mode.

## Host appearance and navigation

The embedded dashboard and gallery use the framework-neutral `App` from `@modelcontextprotocol/ext-apps`. They apply the host’s light or dark theme, `styles.variables` and `styles.css.fonts` on connection and on host context changes. The showcase maps primary and secondary backgrounds and borders, primary through tertiary text, the primary focus ring, sans and monospace fonts, and xs through full corner radii to local tokens. A new styles object replaces the previous overrides. Omitted variables revert to the local theme, and an empty styles object also removes the host font rules. A notification without styles leaves them intact.

The embedded gallery asks the host to open external links through `app.openLink()` when it advertises `openLinks`. If support is unavailable, the host declines, or the request fails, the gallery shows a message by the credits and stays in the frame. Standalone links use ordinary browser navigation.

## Dashboard state

The demo store is shared across clients in each server process. Edits and resets affect other users of that instance. Search, page, selection and unsaved customer and message drafts live in the frame and are lost on reload.

The dashboard advertises `inline` and `fullscreen` in `appCapabilities.availableDisplayModes`. It uses `connect()`, `getHostCapabilities()` and `getHostContext()` to negotiate features and read host state. See [browser SDK pins, ZIP preflight and host acceptance](browser-compatibility.md).

- With `serverTools` support, the dashboard uses `callServerTool()` to search and save synthetic customers. A host tool result received through `ontoolresult` schedules a refetch using the frame’s current query and page. The dashboard ignores the notification payload. Refreshes and saves run in sequence. Clean editors follow the latest record. When the selected customer changes during an unsaved edit, the user can keep the draft or reload the latest values. When the customer leaves the results, the user can keep or discard the draft.
- The dashboard accepts a customer page only when its page number, size and row count agree with the request and total. If the result set shrinks, the server can return the new last page. Blank or duplicate customer IDs and incomplete pages leave the previous rows, editor and model context intact. A subsequent valid refresh clears the refresh error.
- With text support in `updateModelContext`, selecting a customer uses `updateModelContext()` to replace the previous description with the current record. Canceling the edit, saving successfully, or losing the selected customer from the results clears the context with empty content.
- With text support in `message`, the composer sends a non-empty user message through `sendMessage()`. The draft clears after a successful send and stays available if the request fails or the host rejects it.
- The display switch uses `requestDisplayMode()` only when the host lists the target mode in `availableDisplayModes`. It shows the actual mode returned by the host. The `onhostcontextchanged` handler applies updates to the reported mode, available modes, and theme.

When a feature is unavailable, the dashboard disables the related controls and explains the limitation.

## Iframe guidance

- Do not depend on ASP.NET Core session cookies.
- Do not navigate to authentication pages inside the resource.
- Do not submit ordinary forms away from the resource document.
- Do not embed credentials or sensitive per-user information in reusable HTML.
- Request protected changes through tools and refresh from tool results.
- Provide a separate authorized browser adapter when the same Razor view runs outside the host.

Conversation panel, sidebar, and other OpenAI-specific host features sit outside the official MCP Apps SDK. Those contracts belong in `Incursa.OpenAI.Mcp.Extensions`. The visual library stays independent of both sets of host contracts.
