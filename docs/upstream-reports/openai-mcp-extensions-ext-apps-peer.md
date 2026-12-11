# Draft issue — OpenAI MCP extensions exclude ext-apps 2.x from the npm peer range

`@openai/mcp-extensions@0.2.2` declares an optional `@modelcontextprotocol/ext-apps` peer of `^1.7.5`. Installing both packages in a fresh project fails with the official bridge's `2.0.4` and `2.1.0` releases.

## Reproduction

Use Node.js `24.22.3` and npm `11.21.1` with default peer resolution. Run each pairing in a new temporary directory.

```sh
mkdir peer-repro
cd peer-repro
npm init -y
npm view --registry=https://registry.npmjs.org @openai/mcp-extensions@0.2.2 peerDependencies peerDependenciesMeta
npm install --registry=https://registry.npmjs.org --save-exact \
  @modelcontextprotocol/ext-apps@2.1.0 @openai/mcp-extensions@0.2.2
```

## Expected

If the extensions support ext-apps 2.x, the package declares a tested peer range and the default npm resolver installs both. If support is limited to 1.x, the browser setup instructions identify a supported pin.

## Actual

npm exits with `ERESOLVE` and reports `peerOptional @modelcontextprotocol/ext-apps@"^1.7.5"`. Substituting `2.0.4` yields the same error. Substituting `1.7.5` allows installation. This reproduction covers npm resolution only.
