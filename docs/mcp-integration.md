# MCP App integration

Use `ModelContextProtocol.Extensions.Apps` and call `.WithMcpApps()` before registering Razor resources. `WithRazorMcpApp` creates a resource with the official `text/html;profile=mcp-app` MIME type and attaches CSP/preferences through the official Apps metadata types.

Associate tools with resources using the official `[McpAppUi(ResourceUri = "ui://...")]` attribute. The helper intentionally does not replace tool registration or host metadata contracts.

The showcase browser bundle uses the official `App` class from `@modelcontextprotocol/ext-apps` for the MCP dashboard. The app advertises `inline` and `fullscreen` in `appCapabilities.availableDisplayModes` and uses `connect()` to negotiate with the host. The dashboard reads the negotiated features through `getHostCapabilities()` and the host state through `getHostContext()`. [Browser SDK pins, ZIP preflight, and host acceptance](browser-compatibility.md)

- With `serverTools` support, the dashboard uses `callServerTool()` to search and save synthetic customers. A host tool result received through `ontoolresult` schedules a refresh. Refreshes and saves run in sequence. When the selected customer changes during an edit, the user can keep the draft or reload the latest values. When the customer leaves the results, the user can keep or discard the draft.
- The dashboard accepts a customer page only when its page number, size and row count agree with the request and total. If the result set shrinks, the server can return the new last page. Blank or duplicate customer IDs and incomplete pages leave the previous rows, editor and model context intact. A subsequent valid refresh clears the refresh error.
- With text support in `updateModelContext`, selecting a customer uses `updateModelContext()` to replace the previous description with the current record. Canceling the edit, saving successfully, or losing the selected customer from the results clears the context with empty content.
- With text support in `message`, the composer sends a non-empty user message through `sendMessage()`. The draft clears after a successful send and stays available if the request fails or the host rejects it.
- The display switch uses `requestDisplayMode()` only when the host lists the target mode in `availableDisplayModes`. It shows the actual mode returned by the host. The `onhostcontextchanged` handler applies updates to the reported mode, available modes, and theme.

When a feature is unavailable, the dashboard disables the related controls and explains the limitation.

Inline bundles are the default for MCP resources. Linked assets are available for normal browser rendering. Configure `ConnectDomains` only for origins the embedded app must contact, and `ResourceDomains` only for required external images/fonts/assets. Keep both lists empty for a self-contained resource.

Normal browser assumptions do not automatically hold in a host iframe:

- Do not depend on ASP.NET Core session cookies.
- Do not navigate to authentication pages inside the resource.
- Do not submit ordinary forms away from the resource document.
- Do not embed credentials or sensitive per-user information in reusable HTML.
- Request protected changes through tools and refresh from tool results.
- Provide a separate authorized browser adapter when the same Razor view runs outside the host.

Conversation panel, sidebar, and other OpenAI-specific host features sit outside the official MCP Apps SDK. Those contracts belong in `Incursa.OpenAI.Mcp.Extensions`. The visual library stays independent of both sets of host contracts.
