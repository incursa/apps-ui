# Private deployment

See [Package consumption](package-consumption.md) for local artifact verification and hosted readiness checks.

## Local development

Run the showcase with no production credentials:

```powershell
npm install
npm run build
dotnet run --project samples/Incursa.Apps.UI.Showcase -f net10.0
```

The checked-in sample uses only synthetic data. Any development authentication bypass must be registered only when `IHostEnvironment.IsDevelopment()` and must fail closed in other environments. The baseline showcase leaves OAuth deployment wiring to the hosting application rather than shipping a permissive production fallback.

## Linux LXC

Install the matching .NET ASP.NET Core runtime, copy a Release publish directory, and run the application as a restricted service account. Bind Kestrel to a loopback or private interface behind the tunnel. Expose `/health` for local supervision and `/mcp` for Streamable HTTP.

Example service environment (values are placeholders):

```text
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:8080
WorkOS__Issuer=https://auth.example.com/
WorkOS__Audience=https://apps-ui.example.com/mcp
WorkOS__RequiredScopes=apps-ui.read apps-ui.write
```

Validate issuer, signature/JWKS, audience/resource indicator, expiry/not-before, required scopes, organization membership, and any development-user allowlist on every protected operation. Return an MCP-compatible `401` challenge for missing/invalid tokens and `403` for authenticated callers without required permission.

## WorkOS AuthKit and Connect

Configure AuthKit as the OAuth authorization server and this ASP.NET Core service as the resource server. Publish authorization-server metadata from the AuthKit domain and protected-resource metadata for the MCP resource. Configure the MCP resource URI/audience consistently in WorkOS Connect, ChatGPT, and ASP.NET Core token validation.

The discovery flow must remain reachable without an interactive Cloudflare Access challenge. Do not put an Access login page or service-token requirement in front of MCP discovery or `/mcp`; it interferes with the client’s OAuth flow. Cloudflare may still provide TLS, tunnel transport, rate limits, and non-interactive network controls that do not replace OAuth.

Do not log tokens. Keep WorkOS API keys and client secrets in the service secret store, never resource HTML or plugin files.

## Cloudflare Tunnel

Example ingress shape:

```yaml
tunnel: <tunnel-id>
credentials-file: /etc/cloudflared/<tunnel-id>.json
ingress:
  - hostname: apps-ui.example.com
    service: http://127.0.0.1:8080
    originRequest:
      noTLSVerify: false
  - service: http_status:404
```

The owner must create the tunnel, DNS route, WorkOS application, credentials, and private ChatGPT installation. This repository does not make those infrastructure changes.

## Private ChatGPT installation

Prepare a copy of [`plugin`](../plugin) for the intended workspace. Replace the placeholder HTTPS URL in `mcp.json` with the hosted MCP endpoint. The portable configuration describes the transport and endpoint. Configure OAuth in the hosting application and choose the supported client registration mode when setting up the connection in ChatGPT. The root `plugin.json`, `mcp.json`, `assets/`, and `skills/` form the portable package. Keep them at the archive root if you package the directory as a ZIP.

Create a private custom plugin or MCP server in ChatGPT, install it only in the intended development workspace, invoke the gallery and dashboard tools, and refresh plugin metadata after manifest, icons, tools, resources, or extension metadata changes.

Verify in the real host: OAuth discovery and consent, tool/resource association, iframe CSP, theme changes, inline/expanded modes, tool-result refresh, mobile layout, settings/deep links/mentions when supported, and logout/revocation behavior. Browser and protocol tests do not prove these host behaviors.
