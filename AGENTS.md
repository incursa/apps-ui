# Agent Instructions

This repository is the private authority for `@incursa/apps-ui` and `Incursa.Apps.UI.AspNetCore`.

- Keep the browser package framework-independent. React must not be a runtime dependency.
- Prefer semantic HTML and CSS. Add custom elements only for behavior that native HTML does not provide consistently.
- Keep MCP protocol and host-extension contracts out of the visual package. The ASP.NET Core integration may depend on the official MCP Apps package and Incursa's separate OpenAI MCP extensions package.
- Preserve OpenAI MIT attribution for adapted design tokens and component behavior. Do not imply that Incursa components are official OpenAI components.
- Keep durable documentation timeless. Put branch, PR, validation-run, and rollout snapshots in ClickUp or pull requests.
- Do not publish npm, NuGet, plugin, or deployment artifacts without explicit owner authorization.
- Run `npm run verify` and `dotnet test Incursa.Apps.UI.slnx -c Release` for public-surface changes.
