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
import { parseArgs } from "node:util";
import { once } from "node:events";
import { spawn, spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { basename, join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import AdmZip from "adm-zip";
import { candidateDigest, readNuspec } from "./collect-nuget-evidence.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const artifacts = join(root, "artifacts");
const scratch = join(root, ".tmp");
await mkdir(scratch, { recursive: true });
const temp = await mkdtemp(join(scratch, "showcase-"));
const consumer = join(temp, "consumer");
const publish = join(temp, "publish");
const packageId = "Incursa.Apps.UI.AspNetCore";
const showcaseName = "Incursa.Apps.UI.Showcase";
const libraryProject = join(root, "src", packageId, `${packageId}.csproj`);
const showcase = join(root, "samples", showcaseName);
const consumerProject = `${showcaseName}.csproj`;
const config = join(consumer, "NuGet.Config");
const buildEnv = {
  ...process.env,
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE: "true",
  DOTNET_NOLOGO: "1",
  NUGET_FALLBACK_PACKAGES: "",
  NUGET_PACKAGES: join(temp, "packages"),
};

function dotnet(args, cwd = root) {
  const result = spawnSync("dotnet", args, {
    cwd, env: buildEnv, encoding: "utf8", maxBuffer: 4 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`dotnet ${args.join(" ")} failed (${result.error ?? result.signal ?? result.status})\n${result.stdout ?? ""}${result.stderr ?? ""}`);
  }
  return result.stdout;
}

async function prepareConsumer(path, expectedDigest) {
  const script = await stat(join(showcase, "wwwroot", "js", "showcase.js")).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!script?.isFile()) {
    throw new Error("Showcase wwwroot/js/showcase.js is missing. Run npm run build first.");
  }

  const source = join(temp, "source");
  await mkdir(source, { recursive: true });
  await mkdir(artifacts, { recursive: true });
  const excluded = new Set(["bin", "obj", "node_modules", "Client"]);
  await cp(showcase, consumer, {
    recursive: true,
    filter: path => !excluded.has(basename(path)) && !path.endsWith(".csproj"),
  });
  await writeFile(config, `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="local" value="${relative(consumer, source)}" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="local"><package pattern="${packageId}" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
  <fallbackPackageFolders><clear /></fallbackPackageFolders>
</configuration>
`);

  // MSBuild evaluates the library version and the pins from Directory.Packages.props.
  const { Properties, Items } = JSON.parse(dotnet([
    "msbuild", libraryProject, "-nologo", "-p:Configuration=Release",
    "-getProperty:PackageVersion", "-getItem:PackageVersion",
  ]));
  // NuGet omits SemVer build metadata from the package file name.
  const expectedName = `${packageId}.${Properties.PackageVersion.split("+")[0]}.nupkg`;
  const findArtifact = async () => (await readdir(artifacts, { withFileTypes: true }))
    .find(entry => entry.isFile() && entry.name === expectedName)?.name;
  const candidate = path ? resolve(path) : join(artifacts, expectedName);
  if (!path && !(await findArtifact())) {
    dotnet(["restore", libraryProject, "--configfile", config, "-p:Configuration=Release"]);
    dotnet(["pack", libraryProject, "-c", "Release", "-o", artifacts, "--no-restore"]);
  }
  const bytes = await readFile(candidate);
  const digest = candidateDigest(bytes, expectedDigest);
  const archive = new AdmZip(bytes);
  const { packageVersion: packedVersion } = await readNuspec(archive.readAsText(`${packageId}.nuspec`));
  const artifact = `${packageId}.${packedVersion}.nupkg`;
  if (basename(candidate) !== artifact) throw new Error("Candidate filename does not match its nuspec.");
  await writeFile(join(source, artifact), bytes);
  const pinnedVersion = id => {
    const version = Items.PackageVersion.find(item => item.Identity === id)?.Version;
    if (!version) throw new Error(`Missing ${id} version in Directory.Packages.props`);
    return version;
  };

  await writeFile(join(consumer, consumerProject), `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <ManagePackageVersionsCentrally>false</ManagePackageVersionsCentrally>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <NoWarn>$(NoWarn);MCPEXP003</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="${packageId}" Version="[${packedVersion}]" />
    <PackageReference Include="ModelContextProtocol.AspNetCore" Version="[${pinnedVersion("ModelContextProtocol.AspNetCore")}]" />
    <PackageReference Include="ModelContextProtocol.Extensions.Apps" Version="[${pinnedVersion("ModelContextProtocol.Extensions.Apps")}]" />
  </ItemGroup>
</Project>
`);
  const consumerProps = ["-p:Configuration=Release", "-p:ImportDirectoryBuildProps=false", "-p:ImportDirectoryBuildTargets=false"];
  dotnet(["restore", consumerProject, "--configfile", config, "--no-http-cache", ...consumerProps], consumer);
  const restored = join(buildEnv.NUGET_PACKAGES, packageId.toLowerCase(), packedVersion.toLowerCase(), artifact.toLowerCase());
  if (!bytes.equals(await readFile(restored))) throw new Error("Restored archive differs from the candidate.");
  console.log(candidate, digest);
  dotnet(["publish", consumerProject, "-o", publish, "--no-restore", ...consumerProps], consumer);
  const assembly = packageId + ".dll";
  const published = await readFile(join(publish, assembly));
  if (!archive.readFile("lib/net10.0/" + assembly)?.equals(published)) {
    throw new Error("Published Razor assembly differs from the candidate.");
  }
  return artifact;
}

async function smokeTest(browser) {
  const child = spawn("dotnet", [`${showcaseName}.dll`, "--urls", "http://127.0.0.1:0"], {
    cwd: publish,
    env: {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      DOTNET_ROOT: process.env.DOTNET_ROOT,
      DOTNET_ENVIRONMENT: "Production",
      ASPNETCORE_ENVIRONMENT: "Production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  let stopped = false;
  const closed = new Promise(resolve => child.once("close", () => {
    stopped = true;
    resolve();
  }));
  child.on("error", error => { logs += `\n${error.message}\n`; });
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8").on("data", chunk => { logs += chunk; });
  }
  const interrupt = () => {
    process.exitCode = 1;
    child.kill();
  };
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", interrupt);

  try {
    // Port 0 lets Kestrel reserve an available port without a separate bind and release.
    const deadline = Date.now() + 30_000;
    let baseUrl;
    let health;
    while (!stopped && Date.now() < deadline) {
      baseUrl = logs.match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)\b/)?.[1];
      if (baseUrl) {
        health = await request(baseUrl, "/health").catch(() => undefined);
        if (health?.status === 200) break;
      }
      await delay(100);
    }
    if (health?.status !== 200) {
      throw new Error(`Showcase did not become healthy on loopback${stopped ? " (server exited)" : ""}${health ? ` (HTTP ${health.status})` : ""}`);
    }
    const healthData = JSON.parse(health.body);
    if (healthData.data !== "synthetic") {
      throw new Error(`Expected /health to report synthetic data, got ${JSON.stringify(healthData)}`);
    }
    for (const path of ["/", `/_content/${packageId}/apps-ui/apps-ui.css`]) {
      const response = await request(baseUrl, path);
      if (response.status !== 200) throw new Error(`GET ${path} returned HTTP ${response.status}`);
    }

    const headers = { Accept: "application/json, text/event-stream", "Content-Type": "application/json" };
    async function rpc(method, id, params) {
      const { status, headers: responseHeaders, body } = await request(baseUrl, "/mcp", {
        method: "POST", headers, timeout: method === "resources/read" ? 30_000 : 5_000, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      });
      if (status < 200 || status >= 300) throw new Error(`MCP ${method} returned HTTP ${status}: ${body}`);
      if (id === undefined) return;
      const payload = responseHeaders["content-type"]?.includes("text/event-stream")
        ? body.split(/\r?\n/).find(line => line.startsWith("data:"))?.slice(5)
        : body;
      if (!payload) throw new Error(`MCP ${method} returned an empty response`);
      const reply = JSON.parse(payload);
      if (reply.jsonrpc !== "2.0" || reply.id !== id || reply.error || !reply.result) {
        throw new Error(`MCP ${method} failed: ${JSON.stringify(reply)}`);
      }
      const sessionId = responseHeaders["mcp-session-id"];
      if (sessionId) headers["Mcp-Session-Id"] = sessionId;
      return reply.result;
    }

    const initialization = await rpc("initialize", 1, {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "showcase-artifact-test", version: "1" },
    });
    if (!initialization.protocolVersion) throw new Error("MCP initialize did not return a protocol version");
    headers["MCP-Protocol-Version"] = initialization.protocolVersion;
    await rpc("notifications/initialized");
    const { tools } = await rpc("tools/list", 2);
    const dashboard = "ui://incursa-apps-ui/dashboard";
    const galleryUri = "ui://incursa-apps-ui/gallery";
    for (const name of ["open_business_dashboard", "list_demo_customers", "save_demo_customer", "open_component_gallery"]) {
      const tool = tools.find(item => item.name === name);
      assert.equal(tool?._meta?.ui?.resourceUri, name === "open_component_gallery" ? galleryUri : dashboard, name);
    }
    const { resources } = await rpc("resources/list", 3);
    let requestId = 4;
    for (const uri of [dashboard, galleryUri]) {
      const { contents } = await rpc("resources/read", requestId++, { uri });
      const resource = contents.find(item => item.uri === uri);
      for (const item of [resources.find(entry => entry.uri === uri), resource]) {
        assert.equal(item?.mimeType, "text/html;profile=mcp-app", uri);
        assert.deepEqual(item._meta?.ui, { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } }, uri);
      }
      const html = resource.text;
      const gallery = uri.endsWith("/gallery");
      if (!html?.includes(gallery ? "Apps UI gallery" : "dashboard-message-unavailable")) {
        throw new Error("Missing rendered view for " + uri);
      }
      const library = "/_content/" + packageId + "/apps-ui/";
      const assets = [library + "apps-ui.css", library + "apps-ui.js", "/js/showcase.js"];
      if (gallery) assets.push(library + "apps-markdown.js");
      for (const path of assets) {
        const asset = await request(baseUrl, path);
        const css = path.endsWith(".css");
        const open = css ? "<style>" : '<script type="module">';
        const close = css ? "</style>" : "</script>";
        const inline = css ? asset.body.replace(/<\/style/gi, "<\\/style") : asset.body.replace(/<\/script/gi, "<\\/script");
        if (asset.status !== 200 || !inline.trim() || !html.includes(open + inline + close)) {
          throw new Error("Missing inline asset " + path + " in " + uri);
        }
      }
    }

    const result = await rpc("tools/call", requestId, {
      name: "list_demo_customers", arguments: { query: "Aster Works" },
    });
    const rows = result.structuredContent?.Items;
    if (result.isError || rows?.length !== 1 || rows[0]?.Name !== "Aster Works") {
      throw new Error("Direct MCP customer search did not return Aster Works.");
    }

    if (browser) {
      const runner = spawn(process.execPath, [
        fileURLToPath(import.meta.resolve("@playwright/test/cli")), "test", "mcp-dashboard.spec.ts", "--workers=1", "--timeout=90000",
      ], {
        cwd: root, stdio: "inherit",
        env: { ...process.env, APPS_UI_SHOWCASE_PORT: new URL(baseUrl).port },
      });
      const [code] = await once(runner, "close");
      if (code !== 0) throw new Error("Packaged showcase browser tests failed.");
    }
  } catch (error) {
    if (logs) console.error(logs.trimEnd());
    throw error;
  } finally {
    if (!stopped) {
      child.kill();
      await Promise.race([closed, delay(3_000, undefined, { ref: false })]);
      if (!stopped) child.kill("SIGKILL");
    }
    await closed;
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}

function request(baseUrl, path, { method = "GET", headers, body, timeout = 5_000 } = {}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(baseUrl + path, { method, headers, agent: false, signal: AbortSignal.timeout(timeout) }, response => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { text += chunk; });
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body: text }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

try {
  const { values, positionals } = parseArgs({
    options: { sha256: { type: "string" }, browser: { type: "boolean" } },
    allowPositionals: true,
  });
  if (positionals.length > 1 || positionals[0] === "" || (values.sha256 !== undefined && !positionals[0])) {
    throw new Error("Usage: npm run test:showcase-artifacts -- [candidate.nupkg [--sha256 digest]] [--browser]");
  }
  const artifact = await prepareConsumer(positionals[0], values.sha256);
  await smokeTest(values.browser);
  console.log(`Showcase smoke test passed from ${artifact}: synthetic health, homepage, CSS, and MCP initialization, direct customer search, and resources.`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await rm(temp, { recursive: true, force: true, maxRetries: 3 });
}
