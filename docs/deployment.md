# Deployment

## Local development

Run the showcase with synthetic data and without production credentials.

```sh
npm ci
npm run build
dotnet run --project samples/Incursa.Apps.UI.Showcase -f net10.0
```

The showcase leaves OAuth wiring to the hosting application. If the application has a development authentication bypass, register it only when `IHostEnvironment.IsDevelopment()` and fail closed in every other environment.

## Hosting and ingress

Applications that use the Razor Class Library can restore a released version from nuget.org or restore a package built from source. Both paths include the browser static web assets. [Package consumption](package-consumption.md)

Install the matching ASP.NET Core runtime, deploy a Release publish directory, and run the application as a restricted service account. Bind Kestrel to loopback or a restricted network interface behind a self-hosted reverse proxy or tunnel that terminates TLS. Keep `/health` available for local supervision. Route Streamable HTTP to `/mcp`.

For a reverse proxy on the same host, bind the production service to loopback.

```text
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:8080
```

Use a public HTTPS resource URI such as `https://apps-ui.example.com/mcp` and configure the hosting application and OAuth authorization server for that resource.

## OAuth 2.1

Use an OAuth 2.1 authorization server, such as `https://auth.example.com/`, and configure ASP.NET Core as the resource server. Publish authorization-server metadata and OAuth protected-resource metadata. Use the same resource URI or audience across the authorization server, MCP client, and token validation configuration.

Validate the issuer, signature against trusted signing keys, audience or resource indicator, expiry, not-before time, and required scopes on protected operations. Apply any membership or application authorization checks as well. Return HTTP `401` with an OAuth `WWW-Authenticate` challenge for missing or invalid tokens and HTTP `403` when an authenticated caller lacks permission.

Keep discovery endpoints and `/mcp` reachable without an interactive access challenge at the proxy or tunnel so the client can complete OAuth. Never log tokens. Store client secrets and other credentials in a secret store, and keep them out of generated resource HTML and plugin files.

## Installing in an MCP host

Configure the hosted HTTPS MCP endpoint and supported OAuth client registration mode in the intended MCP host, such as ChatGPT. If the host accepts the portable [plugin example](../plugin), copy it and replace `https://your-mcp-host.example/mcp` in `mcp.json` with your endpoint. Keep `plugin.json`, `mcp.json`, `assets/`, and `skills/` at the archive root if packaging a ZIP.

Run the [hosted readiness checks](package-consumption.md#hosted-readiness-checklist). In the live host, invoke the gallery and dashboard tools and verify the following.

- OAuth discovery, consent, logout, and revocation.
- Tool and resource association, iframe content security policy, and resource rendering.
- Theme changes, inline and expanded display modes, tool-result refresh, and mobile layout.
- Settings, deep links, and mentions where the host supports them.

Refresh the installation's metadata when the manifest, icons, tools, resources, or extensions change. Local browser and protocol tests cannot establish live host behavior.
