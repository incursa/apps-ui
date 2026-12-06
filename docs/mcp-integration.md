# MCP App integration

Use `ModelContextProtocol.Extensions.Apps` and call `.WithMcpApps()` before registering Razor resources. `WithRazorMcpApp` creates a resource with the official `text/html;profile=mcp-app` MIME type and attaches CSP/preferences through the official Apps metadata types.

Associate tools with resources using the official `[McpAppUi(ResourceUri = "ui://...")]` attribute. The helper intentionally does not replace tool registration or host metadata contracts.

The showcase browser bundle imports `App` from `@modelcontextprotocol/ext-apps`. Use that object for initialization, tool calls, tool results, context changes, and lifecycle events. Do not route host communication through application fetch endpoints.

Inline bundles are the default for MCP resources. Linked assets are available for normal browser rendering. Configure `ConnectDomains` only for origins the embedded app must contact, and `ResourceDomains` only for required external images/fonts/assets. Keep both lists empty for a self-contained resource.

Normal browser assumptions do not automatically hold in a host iframe:

- Do not depend on ASP.NET Core session cookies.
- Do not navigate to authentication pages inside the resource.
- Do not submit ordinary forms away from the resource document.
- Do not embed credentials or sensitive per-user information in reusable HTML.
- Request protected changes through tools and refresh from tool results.
- Provide a separate authorized browser adapter when the same Razor view runs outside the host.

Inline, expanded, sidebar, conversation-panel, settings, composer-mention, deep-link, model-context, and message-initiation capabilities are OpenAI host features. Integrate them through `Incursa.OpenAI.Mcp.Extensions` as those contracts become qualified; do not add them to the visual library.
