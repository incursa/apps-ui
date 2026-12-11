/*
 * Copyright (c) Incursa
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import AdmZip from "adm-zip";

const root = resolve(import.meta.dirname, "..");
const name = "incursa-apps-ui-showcase";
const skill = "skills/" + name + "/SKILL.md";
const icons = ["assets/icon.svg", "assets/icon-dark.svg"];
const expectedFiles = ["plugin.json", "mcp.json", skill, ...icons];
const expectedDirectories = ["assets/", "skills/", "skills/" + name + "/"];
const schemaBase = "https://agent-plugins.org/schemas/1.0.0/";

export function buildZip(directory) {
  const zip = new AdmZip({ noSort: true });
  const files = new Map();

  function collectFiles(prefix = "") {
    for (const entry of readdirSync(join(directory, prefix), { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (entry.isDirectory()) {
        assert(expectedDirectories.includes(path + "/"), "Unexpected directory in the plugin source: " + path);
        collectFiles(path + "/");
      } else {
        assert(entry.isFile() && expectedFiles.includes(path), "Unexpected file in the plugin source: " + path);
        files.set(path, readFileSync(join(directory, path)));
      }
    }
  }

  collectFiles();
  for (const path of expectedFiles) {
    assert(files.has(path), "Missing plugin file: " + path);
    const entry = zip.addFile(path, files.get(path));
    // A fixed DOS timestamp and stored entries make the ZIP independent of filesystem metadata and zlib.
    entry.header.time = new Date(2000, 0, 1);
    entry.header.method = 0;
  }
  return zip.toBuffer();
}

function checkManifest(files) {
  const plugin = JSON.parse(files.get("plugin.json"));
  assert.equal(plugin?.$schema, schemaBase + "plugin.schema.json", "Invalid plugin schema.");
  assert.equal(plugin.name, name, "Unexpected plugin name.");
  assert.match(plugin.version ?? "", /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/, "Missing or invalid plugin version.");
  assert(plugin.description?.trim() && plugin.author?.name?.trim(), "Missing plugin description or author.");
  const openai = plugin.extensions?.["com.openai"];
  assert.equal(openai?.onboardingSkill, "./" + skill, "Incorrect onboarding skill path.");
  for (const field of ["displayName", "shortDescription", "developerName", "category"]) {
    assert(openai.interface?.[field]?.trim(), "Missing plugin interface field " + field + ".");
  }
  for (const [field, path] of [["logo", icons[0]], ["composerIcon", icons[0]], ["logoDark", icons[1]], ["composerIconDark", icons[1]]]) {
    assert.equal(openai.interface[field], "./" + path, "Incorrect plugin icon path.");
  }
  return plugin;
}

export function readZip(bytes) {
  const entries = new AdmZip(bytes).getEntries();
  const paths = entries.map(entry => entry.entryName);
  for (const manifest of ["plugin.json", "mcp.json"]) {
    assert(paths.includes(manifest), "Expected " + manifest + " at the ZIP root.");
  }
  assert.equal(new Set(paths).size, paths.length, "Duplicate ZIP entry.");
  const files = new Map();
  for (const entry of entries) {
    const path = entry.entryName;
    if (entry.isDirectory && expectedDirectories.includes(path)) continue;
    const kind = (entry.attr >>> 16) & 0o170000;
    assert(!entry.isDirectory && (kind === 0 || kind === 0o100000) && expectedFiles.includes(path), "Unexpected ZIP entry: " + path);
    assert(entry.header.size > 0 && entry.header.size <= 1024 * 1024, "Invalid plugin file size: " + path);
    files.set(path, entry.getData());
  }
  for (const path of expectedFiles) assert(files.has(path), "Missing plugin file: " + path);

  const plugin = checkManifest(files);
  const mcp = JSON.parse(files.get("mcp.json"));
  assert.equal(mcp?.$schema, schemaBase + "mcp.schema.json", "Invalid MCP schema.");
  assert.deepEqual(Object.keys(mcp).sort(), ["$schema", "mcpServers"]);
  assert.deepEqual(Object.keys(mcp.mcpServers ?? {}), [name], "Expected one MCP server matching the plugin name.");
  const server = mcp.mcpServers[name];
  assert.deepEqual(Object.keys(server ?? {}).sort(), ["type", "url"],
    "Use a portable server entry without embedded headers or extensions.");
  assert.equal(server.type, "streamable-http");
  const endpoint = new URL(server.url);
  assert(endpoint.protocol === "https:" && !endpoint.username && !endpoint.password && !endpoint.hash && !endpoint.search,
    "The MCP endpoint must be HTTPS without credentials, a query, or a fragment.");

  const auth = plugin.extensions?.["com.incursa"]?.mcpAuth;
  assert.deepEqual(Object.keys(auth ?? {}).sort(), ["server", "type"], "Expected showcase MCP auth metadata.");
  assert.equal(auth.server, name, "Auth metadata must name the packaged MCP server.");
  assert(["none", "oauth"].includes(auth.type), "Expected no sign-in or OAuth discovery.");
  if (endpoint.hostname === "your-mcp-host.example") {
    assert.equal(auth.type, "none", "The placeholder template describes the showcase without OAuth.");
  }
  return { files, version: plugin.version, url: server.url, auth: auth.type };
}

function loadWithCodex({ files, version, url }) {
  const clean = mkdtempSync(join(tmpdir(), "apps-ui-plugin-"));
  try {
    const codexHome = join(clean, "codex-home");
    mkdirSync(codexHome);
    const market = join(clean, ".agents", "plugins");
    mkdirSync(market, { recursive: true });
    const marketplace = "showcase-preflight";
    writeFileSync(join(market, "marketplace.json"), JSON.stringify({
      name: marketplace,
      plugins: [{
        name,
        source: { source: "local", path: "./plugin" },
        policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
        category: "Productivity"
      }]
    }));
    for (const [path, data] of files) {
      const dest = join(clean, "plugin", path);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, data);
    }

    function codex(...args) {
      const windows = process.platform === "win32";
      const command = windows ? process.env.ComSpec ?? "cmd.exe" : "codex";
      const commandArgs = windows ? ["/d", "/s", "/c", "codex", ...args] : args;
      const result = spawnSync(command, commandArgs, {
        cwd: clean, env: { ...process.env, CODEX_HOME: codexHome }, encoding: "utf8", timeout: 30_000
      });
      if (result.error?.code === "ENOENT") throw new Error("The local preflight requires the Codex CLI on PATH.");
      if (result.error) throw result.error;
      assert.equal(result.status, 0, "Codex " + args.join(" ") + " failed.\n" + result.stderr);
      return JSON.parse(result.stdout);
    }

    codex("plugin", "marketplace", "add", ".", "--json");
    const installed = codex("plugin", "add", name + "@" + marketplace, "--json");
    assert(installed.name === name && installed.version === version, "The clean loader did not read the root plugin manifest.");
    const server = codex("mcp", "get", name, "--json");
    assert(server.name === name && server.enabled && server.transport?.type === "streamable_http" && server.transport.url === url,
      "The clean loader did not discover the packaged MCP endpoint.");
  } finally {
    rmSync(clean, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const givenZip = args.length === 1 && !args[0].startsWith("-");
  const buildZipFromSource = args.length === 0 || (args.length === 3 && args[0] === "--build");
  assert(givenZip || buildZipFromSource, "Usage: npm run test:plugin-artifact -- [<zip> | --build <plugin-dir> <zip>]");
  const path = resolve(givenZip ? args[0] : args[2] ?? join(root, "artifacts", name + ".zip"));
  const bytes = givenZip ? readFileSync(path) : buildZip(resolve(args[1] ?? join(root, "plugin")));
  const plugin = readZip(bytes);
  loadWithCodex(plugin);
  if (!givenZip) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
  }
  console.log("SHA-256 " + createHash("sha256").update(bytes).digest("hex") + "  " + path);
  console.log("Portable plugin and MCP endpoint discovered in a clean Codex profile (declared auth: " + plugin.auth + ").");
}
