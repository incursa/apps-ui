# Browser bridge compatibility and plugin preflight

## npm SDK pins

The showcase pins `@modelcontextprotocol/ext-apps` to `2.1.0` and imports its framework-neutral `App` entry point. The showcase uses only the official MCP Apps browser SDK. Neither its npm dependencies nor the visual package include `@openai/mcp-extensions`.

Both `@openai/mcp-extensions@0.2.1` and `0.2.2` declare the same optional peers. npm can omit an optional peer, but a peer installed alongside the extensions must satisfy its declared range. [OpenAI extensions package](https://www.npmjs.com/package/@openai/mcp-extensions) · [npm peer dependency metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#peerdependenciesmeta)

| Optional peer | Declared range |
| --- | --- |
| `@modelcontextprotocol/ext-apps` | `^1.7.5` |
| `@modelcontextprotocol/sdk` | `^1.29.0` |
| `@modelcontextprotocol/server` | `^2.0.0` |

If your browser app needs OpenAI extensions, pin `ext-apps@1.7.5` with `mcp-extensions@0.2.2` for a peer-compatible install. Use `0.2.1` if you need to reproduce the local bridge behavior described below. If you need `ext-apps` 2.x, use the official bridge on its own, or wait for an extensions version that declares 2.x support and qualify that pair. The 2.x pairings in the matrix are outside the declared peer range. Avoid bypassing peer resolution with overrides, `--legacy-peer-deps`, or `--force`.

### Clean install matrix

With Node.js `24.22.3` and npm `11.21.1`, each row uses a new directory outside the checkout and npm's default peer resolver. In these checks the ext-apps `latest` dist-tag resolved to `2.0.4`, the highest published ext-apps version was `2.1.0`, and the OpenAI extensions `latest` dist-tag resolved to `0.2.2`.

| `@modelcontextprotocol/ext-apps` | `@openai/mcp-extensions` | npm result |
| --- | --- | --- |
| `2.0.4` | `0.2.1` | Exit 1, `ERESOLVE` |
| `2.0.4` | `0.2.2` | Exit 1, `ERESOLVE` |
| `2.1.0` | `0.2.2` | Exit 1, `ERESOLVE` |
| `1.7.5` | `0.2.1` | Exit 0, both exact pins resolved |
| `1.7.5` | `0.2.2` | Exit 0, both exact pins resolved |

Both successful installs resolved `zod@4.4.3` under `@openai/mcp-extensions`. npm audit flagged that version for a high-severity advisory. [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

```sh
for pair in 2.0.4:0.2.1 2.0.4:0.2.2 2.1.0:0.2.2 1.7.5:0.2.1 1.7.5:0.2.2; do
  (
    project_dir="$(mktemp -d)"
    cd "$project_dir" || exit 1
    npm init -y >/dev/null
    npm install --registry=https://registry.npmjs.org --save-exact \
      "@modelcontextprotocol/ext-apps@${pair%:*}" "@openai/mcp-extensions@${pair#*:}" &&
      npm ls --depth=0
  )
done
```

### Local behavior and host coverage

- A local official MCP Apps iframe bridge using the npm-installed `1.7.5` / `0.2.1` pair verified direct calls, MCP read-back, model-context selection, replacement and clearing, raw draft metadata, and fullscreen and deep-link messaging. The matrix verifies installability for the `0.2.2` pair.
- The repository's Playwright test reads the real Razor resource and exercises tools against the local showcase through a simulated host. A script-only iframe supports the dashboard's JavaScript-handled search and save forms. If the bridge fails to connect, the dashboard reports the failure and disables embedded actions. A direct MCP call can still list synthetic customers.
- The CDN pair, live ChatGPT and Claude integration, and native host rendering require separate qualification.

## Exact portable ZIP preflight

With the Codex CLI on `PATH`, build and check the showcase ZIP, or check the exact bytes of an existing ZIP.

```sh
npm run test:plugin-artifact
npm run test:plugin-artifact -- artifacts/incursa-apps-ui-showcase.zip
```

The default command builds `artifacts/incursa-apps-ui-showcase.zip` with fixed ZIP metadata. The check reports the SHA-256 digest of the bytes it validated. It requires `plugin.json` and `mcp.json` at the archive root, verifies the manifest fields and referenced skill and icons, and rejects unexpected files and compatibility-only layouts such as `.codex-plugin/plugin.json`. The check extracts the accepted files into a temporary directory, installs the local package in a fresh Codex profile, and verifies that the loader reads the manifest version and discovers the configured MCP endpoint.

The showcase declares its expected auth mode in `plugin.json` under `extensions["com.incursa"].mcpAuth`. The checked-in template declares `none`, matching the showcase's development server. For an OAuth-protected deployment that supports discovery, set the mode to `oauth` and keep the server name aligned with `mcp.json`. This metadata is used by the preflight. The hosting application and target client handle OAuth.

OpenAI's upload format documents per-server `extensions["com.openai"].auth` in `mcp.json`. The portable Agent Plugins 1.0.0 server schema and the Codex loader used by this preflight reject that extra field. Treat an upload that requires this field as a separate target artifact with its own digest and loader outcome. [Agent Plugins MCP schema](https://agent-plugins.org/schemas/1.0.0/mcp.schema.json) · [OpenAI packaging guidance](https://developers.openai.com/plugins/build/plugins#configure-mcp-authentication) · [Codex loader report](https://github.com/openai/codex/issues/53658)

## Manual actual-host acceptance

This check is manual. Run it with synthetic data in an authorized test workspace for each intended host.

1. Stage a copy of `plugin/` outside the checkout. Set the packaged URL and auth expectation for the test deployment. Check the server's HTTPS ingress and OAuth discovery as applicable. Keep credentials in the host's connection setup. [Deployment checks](deployment.md)
2. If the host accepts the portable format, build the candidate with `npm run test:plugin-artifact -- --build /path/to/plugin /path/to/candidate.zip`. Retain the reported digest and install that exact ZIP. For a host-specific archive, record its own digest and preflight outcome. If the host supports only endpoint-based connections, record that path and leave ZIP acceptance unverified.
3. Remove the prior test connector or plugin and its saved connection in the intended host. Start a fresh conversation, install the candidate or configure the endpoint, and complete the host's sign-in flow if required.
4. Invoke `open_business_dashboard`. Confirm the native host displays the dashboard and search for **Aster Works** in the iframe. Record the result of the iframe tool call.
5. Repeat without MCP Apps support, using a test client or host mode that exposes only MCP tools. Invoke `list_demo_customers` with query `Aster Works` directly and record the returned result. If the UI opens without a working bridge, record the visible failure status and which actions are disabled. Record any mode the host cannot exercise as untested.

| Field | Value to record |
| --- | --- |
| Client and version | `<client and version>` |
| Package SHA-256 | `<digest of exact ZIP, or endpoint-only>` |
| Server commit | `<deployed commit>` |
| Connector and account | `<test-connector>` and `<test-account>` placeholders only |
| Clean setup | `<prior connection removed, install path and auth outcome>` |
| Tool and rendering outcome | `<dashboard rendered and search result, or observed failure>` |
| Fallback outcome | `<direct tool result, disabled controls if visible, or untested reason>` |
