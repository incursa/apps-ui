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
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import AdmZip from "adm-zip";
import { Window } from "happy-dom";

const packageId = "Incursa.Apps.UI.AspNetCore";
const feed = "https://api.nuget.org/v3/index.json";
const frameworks = ["net8.0", "net10.0"];

async function verifyPackageContents(metadata, archive) {
  const repository = "https://github.com/incursa/apps-ui";
  const field = name => metadata.querySelector(name)?.textContent?.trim();
  assert.equal(field("authors"), "Incursa");
  assert.equal(field("projectUrl"), repository);
  assert.equal(metadata.querySelector("repository")?.getAttribute("url"), repository);
  assert.equal(field("license"), "Apache-2.0");
  assert.equal(metadata.querySelector("license").getAttribute("type"), "expression");
  assert.equal(field("icon"), "icon.png");
  assert.equal(archive.getEntries().filter(entry => entry.entryName.toLowerCase() === "icon.png").length,
    1, "Expected exactly one icon.png at the package root.");
  assert.equal(field("readme"), "README.md");
  assert.match(field("title"), /ASP\.NET Core/);
  assert.match(field("description"), /Razor/);
  assert.match(field("tags"), /\bmcp-apps\b/);

  const files = {
    "icon.png": `src/${packageId}/NuGet/icon.png`,
    "README.md": `src/${packageId}/README.md`,
    LICENSE: "LICENSE",
    NOTICE: "packages/apps-ui/NOTICE",
  };
  for (const [entry, source] of Object.entries(files)) {
    const expected = await readFile(new URL("../" + source, import.meta.url));
    assert(archive.readFile(entry)?.equals(expected), `Missing or incorrect package entry: ${entry}`);
  }
  for (const name of ["marked-LICENSE.txt", "dompurify-LICENSE.txt"]) {
    assert(archive.readAsText("staticwebassets/apps-ui/" + name).trim(), `Missing license: ${name}`);
  }
  for (const framework of frameworks) {
    const docs = archive.readAsText(`lib/${framework}/${packageId}.xml`);
    assert(docs.includes("ServiceCollectionExtensions.AddIncursaAppsUi"), `Missing API documentation for ${framework}`);
  }
}

export async function readNuspec(xml, archive) {
  const window = new Window();
  try {
    const document = new window.DOMParser().parseFromString(xml, "application/xml");
    const metadata = document.querySelector("package > metadata");
    const id = metadata?.querySelector("id")?.textContent;
    const version = metadata?.querySelector("version")?.textContent;
    if (id !== packageId || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(version)) {
      throw new Error(`Expected the ${packageId} ID and a package version in the nuspec.`);
    }

    const groups = metadata.querySelectorAll("dependencies > group");
    const dependencyGroups = Object.fromEntries(Array.from(groups, group => [
      group.getAttribute("targetFramework"),
      Array.from(group.querySelectorAll("dependency"), dependency =>
        Object.fromEntries(Array.from(dependency.attributes, attribute => [attribute.name, attribute.value]))),
    ]));
    if (groups.length !== frameworks.length || !frameworks.every(framework => Object.hasOwn(dependencyGroups, framework))) {
      throw new Error(`Expected nuspec dependency groups for ${frameworks.join(" and ")}.`);
    }
    if (archive) await verifyPackageContents(metadata, archive);
    return { packageId: id, packageVersion: version, dependencyGroups };
  } finally {
    await window.happyDOM.close();
  }
}

const nugetConfig = `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="candidate" value="source" />
    <add key="nuget.org" value="${feed}" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="candidate"><package pattern="${packageId}" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
  <fallbackPackageFolders><clear /></fallbackPackageFolders>
</configuration>
`;

async function buildConsumer(temp, framework, config, version, sha256) {
  const cwd = join(temp, framework);
  const packages = join(cwd, "packages");
  await mkdir(cwd);
  await writeFile(join(cwd, "Consumer.csproj"), `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>${framework}</TargetFramework>
    <ManagePackageVersionsCentrally>false</ManagePackageVersionsCentrally>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
  </PropertyGroup>
  <ItemGroup>
    <FrameworkReference Include="Microsoft.AspNetCore.App" />
    <PackageReference Include="${packageId}" Version="[${version}]" />
  </ItemGroup>
</Project>
`);
  await writeFile(join(cwd, "Consumer.cs"), `using Incursa.Apps.UI.AspNetCore;
using Microsoft.Extensions.DependencyInjection;

internal static class Consumer
{
    internal static IServiceCollection AddUi(IServiceCollection services) => services.AddIncursaAppsUi();
}
`);

  const env = { ...process.env, NUGET_PACKAGES: packages, NUGET_FALLBACK_PACKAGES: "" };
  const options = { cwd, env, stdio: ["ignore", process.stderr, process.stderr] };
  const props = ["-p:ImportDirectoryBuildProps=false", "-p:ImportDirectoryBuildTargets=false"];
  execFileSync("dotnet", ["restore", "Consumer.csproj", "--configfile", config, "--no-http-cache", ...props], options);

  const idLower = packageId.toLowerCase();
  const versionLower = version.toLowerCase();
  const archive = await readFile(join(packages, idLower, versionLower, `${idLower}.${versionLower}.nupkg`));
  if (createHash("sha256").update(archive).digest("hex") !== sha256) {
    throw new Error(`The restored ${packageId} archive differs from the candidate for ${framework}.`);
  }
  execFileSync("dotnet", ["build", "Consumer.csproj", "-c", "Release", "--no-restore", ...props], options);

  const lock = JSON.parse(await readFile(join(cwd, "packages.lock.json"), "utf8"));
  return lock.dependencies[framework];
}

export function candidateDigest(bytes, expected) {
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (expected !== undefined && digest !== expected.toLowerCase()) {
    throw new Error("Candidate SHA-256 does not match the expected digest.");
  }
  return digest;
}

export async function collectEvidence(candidate, targets = frameworks) {
  const temp = await mkdtemp(join(tmpdir(), "apps-ui-nuget-"));
  try {
    const source = join(temp, "source");
    await mkdir(source);
    const staged = join(source, basename(candidate));
    await copyFile(candidate, staged);
    const archive = new AdmZip(staged);
    const nuspec = await readNuspec(archive.readAsText(`${packageId}.nuspec`), archive);
    if (basename(staged) !== `${packageId}.${nuspec.packageVersion}.nupkg`) {
      throw new Error("Expected the packed filename to match the nuspec package ID and version.");
    }
    const sha256 = candidateDigest(await readFile(staged));
    const config = join(temp, "NuGet.Config");
    await writeFile(config, nugetConfig);
    const resolvedDependencyGraph = {};
    for (const framework of targets) {
      resolvedDependencyGraph[framework] = await buildConsumer(temp, framework, config, nuspec.packageVersion, sha256);
    }
    return { ...nuspec, feed, sha256, resolvedDependencyGraph };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) {
    throw new Error("Usage: npm run --silent verify:nuget-package -- <candidate.nupkg>");
  }
  console.log(JSON.stringify(await collectEvidence(resolve(process.argv[2])), null, 2));
}
