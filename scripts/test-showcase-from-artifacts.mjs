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

import { spawn, spawnSync } from "node:child_process";
import { cp, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { basename, join, relative } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const artifacts = join(root, "artifacts");
const temp = join(root, ".tmp", "showcase-from-artifacts");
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

async function prepareConsumer() {
  const script = await stat(join(showcase, "wwwroot", "js", "showcase.js")).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!script?.isFile()) {
    throw new Error("Showcase wwwroot/js/showcase.js is missing. Run npm run build first.");
  }

  await rm(temp, { recursive: true, force: true });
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
    <add key="local" value="${relative(consumer, artifacts)}" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="local"><package pattern="Incursa.*" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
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
  let artifact = await findArtifact();
  if (!artifact) {
    dotnet(["restore", libraryProject, "--configfile", config, "-p:Configuration=Release"]);
    dotnet(["pack", libraryProject, "-c", "Release", "-o", artifacts, "--no-restore"]);
    artifact = await findArtifact();
  }
  if (!artifact) throw new Error(`Expected packed artifact at ${join(artifacts, expectedName)}`);
  const packedVersion = artifact.slice(packageId.length + 1, -".nupkg".length);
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
  const consumerProps = ["-p:Configuration=Release", "-p:ImportDirectoryBuildProps=false"];
  dotnet(["restore", consumerProject, "--configfile", config, ...consumerProps], consumer);
  dotnet(["publish", consumerProject, "-o", publish, "--no-restore", ...consumerProps], consumer);
  return artifact;
}

async function smokeTest() {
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
        method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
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
    if (!tools?.some(tool => tool.name === "open_business_dashboard")) {
      throw new Error("MCP tools/list did not include open_business_dashboard");
    }
    const { resources } = await rpc("resources/list", 3);
    for (const uri of ["ui://incursa-apps-ui/dashboard", "ui://incursa-apps-ui/gallery"]) {
      if (!resources?.some(resource => resource.uri === uri)) {
        throw new Error(`MCP resources/list did not include ${uri}`);
      }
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

function request(baseUrl, path, { method = "GET", headers, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(baseUrl + path, { method, headers, agent: false, signal: AbortSignal.timeout(5_000) }, response => {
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
  const artifact = await prepareConsumer();
  await smokeTest();
  console.log(`Showcase smoke test passed from ${artifact}: synthetic health, homepage, CSS, and MCP initialization, tools, and resources.`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
