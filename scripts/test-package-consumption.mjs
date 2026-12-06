import { mkdir, rm, writeFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { buildSync } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const temp = resolve(root, ".tmp", "package-consumers");
const artifacts = resolve(root, "artifacts");
const run = (file, args, cwd = root) => {
  const result = spawnSync(file, args, { cwd, encoding: "utf8", stdio: "pipe" });
  if (result.status !== 0) throw new Error(`${file} ${args.join(" ")} failed\n${result.error ?? ""}\n${result.stdout ?? ""}\n${result.stderr ?? ""}`);
};
const runNpm = (args, cwd = root) => process.platform === "win32"
  ? run(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", "npm.cmd", ...args], cwd)
  : run("npm", args, cwd);

await rm(temp, { recursive: true, force: true });
await mkdir(temp, { recursive: true });
await mkdir(artifacts, { recursive: true });

runNpm(["pack", "-w", "@incursa/apps-ui", "--pack-destination", artifacts]);
const tarball = (await readdir(artifacts)).find(file => file.startsWith("incursa-apps-ui-") && file.endsWith(".tgz"));
if (!tarball) throw new Error("npm package artifact was not created");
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
`);
runNpm(["install", resolve(artifacts, tarball), "--ignore-scripts"], npmConsumer);
buildSync({
  absWorkingDir: npmConsumer,
  entryPoints: ["index.ts"],
  bundle: true,
  platform: "browser",
  outfile: "out.js"
});

run("dotnet", ["pack", resolve(root, "src", "Incursa.Apps.UI.AspNetCore", "Incursa.Apps.UI.AspNetCore.csproj"), "-c", "Release", "-o", artifacts]);
const nugetConsumer = resolve(temp, "nuget");
await mkdir(nugetConsumer, { recursive: true });
await writeFile(resolve(nugetConsumer, "Consumer.csproj"), `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFrameworks>net10.0</TargetFrameworks><ManagePackageVersionsCentrally>false</ManagePackageVersionsCentrally></PropertyGroup><ItemGroup><FrameworkReference Include="Microsoft.AspNetCore.App"/><PackageReference Include="Incursa.Apps.UI.AspNetCore" Version="0.1.0"/></ItemGroup></Project>`);
await writeFile(resolve(nugetConsumer, "Class1.cs"), `using Incursa.Apps.UI.AspNetCore; using Microsoft.Extensions.DependencyInjection; internal static class Consumer { internal static IServiceCollection AddUi(IServiceCollection services) => services.AddIncursaAppsUi(); }`);
await writeFile(resolve(nugetConsumer, "NuGet.Config"), `<?xml version="1.0" encoding="utf-8"?><configuration><packageSources><clear/><add key="local" value="${artifacts}"/><add key="nuget.org" value="https://api.nuget.org/v3/index.json"/></packageSources><packageSourceMapping><packageSource key="local"><package pattern="Incursa.*"/></packageSource><packageSource key="nuget.org"><package pattern="*"/></packageSource></packageSourceMapping></configuration>`);
run("dotnet", ["restore", "Consumer.csproj", "--configfile", "NuGet.Config"], nugetConsumer);
run("dotnet", ["build", "Consumer.csproj", "-c", "Release", "--no-restore"], nugetConsumer);
console.log("npm and NuGet package consumption checks passed");
