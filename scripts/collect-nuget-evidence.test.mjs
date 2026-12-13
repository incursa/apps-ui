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

import AdmZip from "adm-zip";
import { expect, test } from "vitest";
import { candidateDigest, readNuspec } from "./collect-nuget-evidence.mjs";

test("pins the exact candidate bytes before restore", () => {
  const bytes = Buffer.from("package");
  const digest = candidateDigest(bytes);
  expect(candidateDigest(bytes, digest.toUpperCase())).toBe(digest);
  expect(() => candidateDigest(Buffer.from("substitute"), digest)).toThrow("SHA-256");
  expect(() => candidateDigest(bytes, "")).toThrow("SHA-256");
});

const nuspec = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://schemas.microsoft.com/packaging/2013/05/nuspec.xsd">
  <metadata>
    <id>Incursa.Apps.UI.AspNetCore</id>
    <version>0.1.1-local.1</version>
    <dependencies>
      <group targetFramework="net8.0">
        <dependency id="System.Text.Json" version="[10.0.16, 11.0.0)" exclude="Build,Analyzers" />
      </group>
      <group targetFramework="net10.0" />
    </dependencies>
    <frameworkReferences><group targetFramework="net10.0" /></frameworkReferences>
  </metadata>
</package>`;

test("captures nuspec dependency groups and preserves version ranges and asset exclusions", async () => {
  expect(await readNuspec(nuspec)).toEqual({
    packageId: "Incursa.Apps.UI.AspNetCore",
    packageVersion: "0.1.1-local.1",
    dependencyGroups: {
      "net8.0": [{ id: "System.Text.Json", version: "[10.0.16, 11.0.0)", exclude: "Build,Analyzers" }],
      "net10.0": [],
    },
  });
});

test("rejects a missing dependency group even when the same framework has a framework reference", async () => {
  await expect(readNuspec(nuspec.replace('<group targetFramework="net10.0" />', ""))).rejects.toThrow("dependency groups");
});

test("rejects missing, substituted or ambiguous package icons", async () => {
  const metadata = nuspec.replace("<metadata>", `<metadata>
    <title>Incursa Apps UI for ASP.NET Core</title>
    <authors>Incursa</authors>
    <projectUrl>https://github.com/incursa/apps-ui</projectUrl>
    <repository type="git" url="https://github.com/incursa/apps-ui" />
    <license type="expression">Apache-2.0</license>
    <icon>icon.png</icon>
    <readme>README.md</readme>
    <description>Razor UI</description>
    <tags>mcp-apps</tags>`);
  const archive = new AdmZip();
  await expect(readNuspec(metadata, archive)).rejects.toThrow("exactly one icon.png");
  archive.addFile("icon.png", Buffer.from("wrong image"));
  await expect(readNuspec(metadata, archive)).rejects.toThrow("incorrect package entry: icon.png");
  archive.addFile("ICON.PNG", Buffer.from("ambiguous image"));
  await expect(readNuspec(metadata, archive)).rejects.toThrow("exactly one icon.png");
});
