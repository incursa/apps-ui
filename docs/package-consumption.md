# Package consumption

## Install from nuget.org

Install the Razor Class Library from nuget.org, the authoritative feed for public releases. [Release identity and provenance](publication-readiness.md#release-identity-and-provenance)

```sh
dotnet add package Incursa.Apps.UI.AspNetCore
```

To pin a specific release, pass `--version '[<version>]'`. Use the version from nuget.org or the local artifact filename in place of `<version>`.

The `@incursa/apps-ui` workspace remains `"private": true` and npm publication is out of scope. Install the tarball from `npm pack` or use the browser assets bundled as Razor static web assets in `Incursa.Apps.UI.AspNetCore`.

## Build and pack local artifacts

From the repository root, install dependencies, build, and pack the two artifacts.

```sh
npm ci
npm run build
mkdir -p artifacts
npm pack -w @incursa/apps-ui --pack-destination artifacts
dotnet pack src/Incursa.Apps.UI.AspNetCore/Incursa.Apps.UI.AspNetCore.csproj -c Release -o artifacts
```

From a clean npm project, install the exact tarball by path.

```sh
npm install --save-exact '/path/to/apps-ui/artifacts/incursa-apps-ui-<version>.tgz'
```

In the clean ASP.NET Core project, save the following as `NuGet.Config`, replace the local path with the absolute path to your `artifacts` folder, then pin the package version and restore as shown after the configuration. The exact package ID mapping routes the Razor library to the local folder. NuGet uses nuget.org for public dependencies. To verify the source of a previously installed version, set `NUGET_PACKAGES` to a new, empty directory before restoring.

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="local" value="/path/to/apps-ui/artifacts" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="local"><package pattern="Incursa.Apps.UI.AspNetCore" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
</configuration>
```

```sh
dotnet add package Incursa.Apps.UI.AspNetCore --version '[<version>]' --no-restore
dotnet restore --configfile NuGet.Config
```

## Verify local consumption

Run the repository checks after `npm run build`.

- `npm run test:consume` packs both libraries into an empty directory, verifies npm lock integrity and version, and compares the isolated .NET restore with the candidate by SHA-256. The strict TypeScript consumer checks component and document listeners. Both the compiler and the browser bundler must resolve imports from the installed package without relying on workspace dependencies. The command reports both paths, versions and hashes.
- `npm run test:showcase-artifacts` uses an isolated NuGet packages folder, publishes the copied showcase against the current NuGet artifact, and checks the production-mode application on loopback. It verifies synthetic health, the homepage, the packaged stylesheet, and MCP initialization, tools, and both rendered resources including their inline bundles. Pass `npm run test:showcase-artifacts -- <path-to-package>` to test a specific candidate independent of the project version.

### Verify a specific showcase build

From the source revision that produced the package, install the locked dependencies and build the browser assets. Set `PACKAGE_PATH` to the signed archive and `PACKAGE_SHA256` to the final package digest from an independently verified signing receipt. An unsigned input and its signed output have different hashes.

```sh
npm ci
npm run build
npm run test:browser:install
npm run test:showcase-artifacts -- "$PACKAGE_PATH" --sha256 "$PACKAGE_SHA256" --browser
```

The digest check runs before restore. The check compares the restored archive and the published .NET 10 Razor assembly with the supplied package. It reads both MCP resources, compares their inline assets with the served files and searches for Aster Works directly through the customer tool.

With `--browser`, Playwright runs the desktop and mobile dashboard tests against that same loopback server. These tests include a script-only iframe search and a missing-bridge fallback. Omit the flag for the protocol checks alone. The digest check assumes a trusted expected value. Verify the signature and provenance separately and follow the [actual-host procedure](browser-compatibility.md) for interactive acceptance.

The NuGet consumer checks also compare the embedded icon, README, license and notice with the checkout and verify that both target frameworks have XML documentation. Run `npm run --silent verify:nuget-package -- <path-to-package>` from the source revision used to build the candidate. This checks the public metadata, the bundled Markdown license texts and the clean restores for both frameworks.

## Confirm artifact identity and release status

The [release workflow](../.github/workflows/nuget-release.yml) uploads `apps-ui-packages-<version>` with the unsigned build and `release-manifest.json`. Check the source repository, commit SHA, release version, package identity and SHA-256 against that build. An attested signing request is still an unsigned input. Signing the assemblies, signing the package and adding the nuget.org repository countersignature can each change its digest. Use the [final release evidence](publication-readiness.md#owner-only-release-steps) to reconcile these stages before treating a version as published.

Use `sha256sum` on systems that provide it or `Get-FileHash -Algorithm SHA256` in PowerShell. Inspect the NuGet archive and its embedded `.nuspec` to confirm the package ID, version, and contents.

```sh
sha256sum 'artifacts/incursa-apps-ui-<version>.tgz' 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
unzip -l 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
```

```powershell
Get-FileHash -Algorithm SHA256 -Path 'artifacts/incursa-apps-ui-<version>.tgz', 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
```

## Host access limitations

Local artifact checks restore public dependencies and exercise the showcase on loopback. A hosted deployment also needs working HTTPS ingress and DNS, OAuth resource-server validation, and end-to-end tests in the intended MCP host. [Hosting and authentication setup](deployment.md)

### Hosted readiness checklist

Replace `https://apps-ui.example.com/mcp` with the hosted MCP URL.

1. On the server, confirm that the loopback `/health` endpoint returns HTTP 200. For example, use `http://127.0.0.1:8080/health`.
2. Send an unauthenticated MCP POST to `https://apps-ui.example.com/mcp` and confirm HTTP 401 with an OAuth `WWW-Authenticate` challenge.
3. Fetch the protected-resource metadata URL from the challenge and confirm that it returns metadata without an interactive access prompt.
4. Initialize an authorized MCP session and confirm that `tools/list` succeeds.
5. Complete the [live host checks](deployment.md#installing-in-an-mcp-host).
