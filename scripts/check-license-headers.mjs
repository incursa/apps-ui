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

import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const ignoredDirectories = new Set([
  ".git", ".tmp", "artifacts", "bin", "dist", "node_modules", "obj",
  "playwright-report", "test-results", "TestResults", "__snapshots__", "snapshots",
]);
const generatedDirectories = [
  "src/Incursa.Apps.UI.AspNetCore/wwwroot/apps-ui",
  "samples/Incursa.Apps.UI.Showcase/wwwroot/js",
];

function isExcluded(path) {
  // Keep the generated brand tokens byte-identical to the shared palette.
  if (path === "samples/Incursa.Apps.UI.Showcase/wwwroot/brand/tokens.css") return true;
  return path.split("/").some(part => ignoredDirectories.has(part) || part.endsWith("-snapshots")) ||
    generatedDirectories.some(directory => path === directory || path.startsWith(directory + "/"));
}

function* walk(directory = "") {
  for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
    const path = directory ? directory + "/" + entry.name : entry.name;
    if (isExcluded(path)) continue;
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile()) yield path;
  }
}

const { settings } = JSON.parse(readFileSync(join(root, "stylecop.json"), "utf8"));
const { copyrightText, companyName } = settings.documentationRules;
const header = copyrightText.replace("{companyName}", companyName);
const lines = header.split("\n");
const csharpHeader = lines.map(line => line ? "// " + line : "//").join("\n");
const blockHeader = "/*\n" + lines.map(line => line ? " * " + line : " *").join("\n") + "\n */";
const razorHeader = "@*\n" + header + "\n*@";
const headers = new Map([
  [".cs", csharpHeader],
  [".cshtml", razorHeader],
  [".ts", blockHeader],
  [".mjs", blockHeader],
  [".js", blockHeader],
  [".css", blockHeader],
]);

const git = spawnSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" });
const files = git.status === 0 ? git.stdout.split("\0").filter(Boolean) : walk();
const failures = [];

for (const path of files) {
  const extension = extname(path);
  const expected = headers.get(extension);
  if (!expected || isExcluded(path)) continue;

  let source;
  try {
    source = readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n");
  } catch (error) {
    if (error.code === "ENOENT") continue; // Tracked file removed from the working tree.
    throw error;
  }
  if ([".ts", ".mjs", ".js"].includes(extension) && source.startsWith("#!")) {
    source = source.replace(/^#![^\n]*\n/, "");
  }
  if (!source.startsWith(expected + "\n\n")) {
    failures.push(`${path} (missing or altered Apache license header)`);
  }
}

const rootLicense = readFileSync(join(root, "LICENSE"));
const packageLicense = readFileSync(join(root, "packages/apps-ui/LICENSE"));
if (!rootLicense.equals(packageLicense)) {
  failures.push("packages/apps-ui/LICENSE (must match the root LICENSE byte for byte)");
}

if (failures.length) {
  console.error("License checks failed:\n" + failures.sort().map(path => "  " + path).join("\n"));
  process.exitCode = 1;
}
