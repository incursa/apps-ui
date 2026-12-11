# Draft issue — Codex CLI accepts a nested plugin directory without loading its manifests

With Codex CLI `0.175.0`, a fresh local marketplace installation succeeds when a portable package is staged one directory below the declared plugin root. The install reports version `local` and the packaged MCP server is absent from `codex mcp list`.

## Reproduction

Run in a shell with Codex on `PATH`. The fixture uses a reserved example domain and a distinct clean profile per layout.

```sh
fixture_dir="$(mktemp -d)"
cd "$fixture_dir" || exit 1
mkdir -p marketplace/.agents/plugins marketplace/portable marketplace/nested
cat > marketplace/portable/plugin.json <<'JSON'
{"$schema":"https://agent-plugins.org/schemas/1.0.0/plugin.schema.json","name":"loader-example","version":"1.0.0"}
JSON
cat > marketplace/portable/mcp.json <<'JSON'
{"$schema":"https://agent-plugins.org/schemas/1.0.0/mcp.schema.json","mcpServers":{"loader-example":{"type":"streamable-http","url":"https://example.com/mcp"}}}
JSON
cp -R marketplace/portable marketplace/nested/plugin

for layout in portable nested; do
  printf '{"name":"loader-test","plugins":[{"name":"loader-example","source":{"source":"local","path":"./%s"},"policy":{"installation":"AVAILABLE","authentication":"ON_INSTALL"},"category":"Productivity"}]}\n' \
    "$layout" > marketplace/.agents/plugins/marketplace.json
  profile="$fixture_dir/profile-$layout"
  mkdir "$profile"
  CODEX_HOME="$profile" codex plugin marketplace add "$fixture_dir/marketplace" --json
  CODEX_HOME="$profile" codex plugin add loader-example@loader-test --json
  CODEX_HOME="$profile" codex mcp list --json
done
```

## Expected

The root layout loads version `1.0.0` and discovers `loader-example`. The nested layout fails with a message identifying the missing root manifest, or explicitly reports that no portable plugin was loaded.

## Actual

Both installations report success. The nested layout reports the fallback version `local` and an empty MCP list. The root layout reports `1.0.0` and lists the packaged HTTPS endpoint.

## Related MCP auth reproduction

In the same fixture, add `"extensions":{"com.openai":{"auth":{"type":"none"}}}` to the root layout's `loader-example` server entry and repeat with a new profile. Installation reads the root manifest and reports `1.0.0`, while `codex mcp list --json` returns an empty list. OpenAI's upload documentation uses this shape, while the portable Agent Plugins 1.0.0 server schema closes the server object. The two formats need a documented compatibility boundary or a loader change. [OpenAI packaging guidance](https://developers.openai.com/plugins/build/plugins#configure-mcp-authentication) · [Agent Plugins MCP schema](https://agent-plugins.org/schemas/1.0.0/mcp.schema.json) · [Existing Codex issue](https://github.com/openai/codex/issues/53658)
