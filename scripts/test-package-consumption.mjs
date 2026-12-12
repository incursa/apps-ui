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

import { createHash } from "node:crypto";
import { collectEvidence } from "./collect-nuget-evidence.mjs";
import { mkdir, mkdtemp, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve, sep } from "node:path";
import { buildSync } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const scratch = resolve(root, ".tmp");
const run = (file, args, cwd = root) => {
  const result = spawnSync(file, args, { cwd, encoding: "utf8", stdio: "pipe" });
  if (result.status !== 0) throw new Error(`${file} ${args.join(" ")} failed\n${result.error ?? ""}\n${result.stdout ?? ""}\n${result.stderr ?? ""}`);
  return result.stdout;
};
const runNpm = (args, cwd = root) => process.platform === "win32"
  ? run(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", "npm.cmd", ...args], cwd)
  : run("npm", args, cwd);

await mkdir(scratch, { recursive: true });
const temp = await mkdtemp(resolve(scratch, "package-consumers-"));
try {
  await verifyPackages(temp);
} finally {
  await rm(temp, { recursive: true, force: true });
}

async function verifyPackages(temp) {
  const artifacts = resolve(temp, "packed");
  await mkdir(artifacts, { recursive: true });

  runNpm(["pack", "-w", "@incursa/apps-ui", "--pack-destination", artifacts]);
  const { version } = JSON.parse(await readFile(resolve(root, "packages/apps-ui/package.json"), "utf8"));
  const tarball = resolve(artifacts, `incursa-apps-ui-${version}.tgz`);
  const integrity = "sha512-" + createHash("sha512").update(await readFile(tarball)).digest("base64");
  const npmConsumer = resolve(temp, "npm");
  await mkdir(npmConsumer, { recursive: true });
  await writeFile(resolve(npmConsumer, "package.json"), JSON.stringify({ name: "apps-ui-consumer", private: true, type: "module" }));
  await writeFile(resolve(npmConsumer, "index.ts"), `
  import { registerAppsUi } from "@incursa/apps-ui";
  import { renderAppsMarkdown } from "@incursa/apps-ui/markdown";
  import { setAppsTheme } from "@incursa/apps-ui/theme";
  import "@incursa/apps-ui/css";
  registerAppsUi();
  renderAppsMarkdown("# Example");
  setAppsTheme("light");
  ${["document", 'document.createElement("apps-tabs")'].map(target => `{
    const target = ${target};
    target.addEventListener("apps-tab-change", event => event.detail.id.toUpperCase());
    target.addEventListener("apps-theme-change", event => event.detail.resolvedTheme.toUpperCase());
    target.addEventListener("apps-sort-change", event => event.detail.direction.toUpperCase());
    target.addEventListener("apps-menu-select", event => event.detail.value.toUpperCase());
    target.addEventListener("apps-tags-change", event => event.detail.values.join(","));
    target.addEventListener("apps-row-toggle", event => event.detail.expanded.valueOf());
    target.addEventListener("apps-date-range-change", event => event.detail.start?.toUpperCase());
    target.addEventListener("apps-combobox-change", event => event.detail.value.toUpperCase());
  }`).join("\n")}
  document.addEventListener("apps-combobox-change", event => {
    event.detail.label.toUpperCase();
    // @ts-expect-error Combobox events do not carry a sort direction.
    event.detail.direction;
  });
  document.addEventListener("apps-toast", event => event.detail.message.toUpperCase());
  `);
  runNpm(["install", tarball, "--ignore-scripts", "--no-audit", "--package-lock=true"], npmConsumer);
  const lock = JSON.parse(await readFile(resolve(npmConsumer, "package-lock.json"), "utf8"));
  const installed = lock.packages["node_modules/@incursa/apps-ui"];
  if (installed?.integrity !== integrity || installed.version !== version) {
    throw new Error("Installed npm package does not match the packed tarball.");
  }
  console.log(tarball, installed.version, installed.integrity);
  const files = run(process.execPath, [resolve(root, "node_modules/typescript/bin/tsc"), "--noEmit", "--strict", "--listFiles",
    "--typeRoots", "node_modules/@types", "--target", "ES2022", "--module", "ESNext",
    "--moduleResolution", "bundler", "index.ts"], npmConsumer);
  // The consumer lives below the workspace. Reject ambient types or imports that only resolve in the checkout.
  const compiler = resolve(root, "node_modules/typescript/lib") + sep;
  const assertLocal = file => {
    const path = resolve(npmConsumer, file);
    if (!path.startsWith(npmConsumer + sep) && !path.startsWith(compiler)) {
      throw new Error("Consumer resolved a workspace dependency: " + file);
    }
  };
  files.trim().split(/\r?\n/).forEach(assertLocal);
  const result = buildSync({
    absWorkingDir: npmConsumer,
    metafile: true,
    entryPoints: ["index.ts"],
    bundle: true,
    platform: "browser",
    outfile: "out.js"
  });
  Object.keys(result.metafile.inputs).forEach(assertLocal);

  run("dotnet", ["pack", resolve(root, "src", "Incursa.Apps.UI.AspNetCore", "Incursa.Apps.UI.AspNetCore.csproj"), "-c", "Release", "-o", artifacts]);
  const packages = (await readdir(artifacts)).filter(file => file.endsWith(".nupkg"));
  if (packages.length !== 1) throw new Error("Expected one freshly packed NuGet archive.");
  const candidate = resolve(artifacts, packages[0]);
  const evidence = await collectEvidence(candidate, ["net10.0"]);
  console.log(candidate, evidence.packageVersion, evidence.sha256);
}
