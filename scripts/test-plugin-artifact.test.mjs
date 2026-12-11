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
import { join } from "node:path";
import test from "node:test";
import AdmZip from "adm-zip";
import { buildZip, readZip } from "./test-plugin-artifact.mjs";

const source = join(import.meta.dirname, "..", "plugin");
const portable = buildZip(source);
const entries = new AdmZip(portable).getEntries();

function fixture(transform) {
  const zip = new AdmZip();
  for (const entry of entries) {
    zip.addFile(...transform(entry.entryName, entry.getData()));
  }
  return zip;
}

function editJson(file, edit) {
  return fixture((name, bytes) => {
    if (name !== file) return [name, bytes];
    const json = JSON.parse(bytes);
    edit(json);
    return [name, Buffer.from(JSON.stringify(json))];
  }).toBuffer();
}

test("the root-layout showcase ZIP is deterministic and has both portable manifests", () => {
  assert.deepEqual(buildZip(source), portable);
  const { files, auth } = readZip(portable);
  assert(files.has("plugin.json"));
  assert(files.has("mcp.json"));
  assert.equal(auth, "none");
});

test("a single enclosing directory hides both manifests", () => {
  const nested = fixture((name, bytes) => ["plugin/" + name, bytes]);
  assert.throws(() => readZip(nested.toBuffer()), /Expected plugin\.json at the ZIP root/);
});

test("Codex compatibility manifest paths do not substitute for portable manifests", () => {
  const compatibility = fixture((name, bytes) => [
    name === "plugin.json" ? ".codex-plugin/plugin.json" : name === "mcp.json" ? ".mcp.json" : name, bytes
  ]);
  assert.throws(() => readZip(compatibility.toBuffer()), /Expected plugin\.json at the ZIP root/);
});

test("the ZIP rejects undeclared entries", () => {
  const zip = new AdmZip(portable);
  zip.addFile("extra.txt", Buffer.from("extra"));
  assert.throws(() => readZip(zip.toBuffer()), /Unexpected ZIP entry: extra\.txt/);
});

test("the ZIP requires manifest identity and matching auth metadata", () => {
  const missingVersion = editJson("plugin.json", plugin => { delete plugin.version; });
  assert.throws(() => readZip(missingVersion), /Missing or invalid plugin version/);
  const missingAuth = editJson("plugin.json", plugin => { delete plugin.extensions["com.incursa"]; });
  assert.throws(() => readZip(missingAuth), /Expected showcase MCP auth metadata/);
  const wrongServer = editJson("plugin.json", plugin => { plugin.extensions["com.incursa"].mcpAuth.server = "different-server"; });
  assert.throws(() => readZip(wrongServer), /Auth metadata must name the packaged MCP server/);
});

test("OpenAI upload auth fields cannot substitute for portable configuration", () => {
  const upload = editJson("mcp.json", mcp => {
    const [server] = Object.values(mcp.mcpServers);
    server.extensions = { "com.openai": { auth: { type: "none" } } };
  });
  assert.throws(() => readZip(upload), /Use a portable server entry/);
});
