# Package consumption

Build and pack from source to install `@incursa/apps-ui` and `Incursa.Apps.UI.AspNetCore` today. Public publication to npmjs.org and nuget.org requires the repository owner's approval and is planned. Use the version from the artifact filename in place of `<version>` throughout this guide.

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

- `npm run test:consume` installs the npm tarball in a temporary project, bundles representative imports, and builds a .NET consumer using the packed NuGet library.
- `npm run test:showcase-artifacts` uses an isolated NuGet packages folder, publishes the copied showcase against the current NuGet artifact, and checks the production-mode application on loopback. It verifies synthetic health, the homepage, the packaged stylesheet, and MCP initialization, tools, and resources.

## Confirm artifact identity and release status

Compare the SHA-256 digest of the file you intend to install with the digest recorded for that exact artifact. Use `sha256sum` on systems that provide it or `Get-FileHash -Algorithm SHA256` in PowerShell. Inspect the NuGet archive and its embedded `.nuspec` to confirm the package ID, version, and contents.

```sh
sha256sum 'artifacts/incursa-apps-ui-<version>.tgz' 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
unzip -l 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
```

```powershell
Get-FileHash -Algorithm SHA256 -Path 'artifacts/incursa-apps-ui-<version>.tgz', 'artifacts/Incursa.Apps.UI.AspNetCore.<version>.nupkg'
```

## Public registry installation after publication

After the chosen version appears on the public registries, install it with an exact version. NuGet uses square brackets to pin both bounds of the version range.

```sh
npm install --save-exact '@incursa/apps-ui@<version>'
dotnet add package Incursa.Apps.UI.AspNetCore --version '[<version>]'
```

## Private registry or mirror (optional)

If your organization mirrors packages, configure the npm scope and NuGet source in your consumer environment. Keep credentials in a user or CI secret.

```ini
@incursa:registry=https://npm.example.com/
//npm.example.com/:_authToken=${NPM_READ_TOKEN}
```

For a NuGet mirror, replace the local source in the example configuration with a source named `mirror` at `https://nuget.example.com/v3/index.json` and use that same key in the package source mapping. If authentication is required, supply it through your credential provider or the `NuGetPackageSourceCredentials_mirror` environment variable with the value `Username=<read-user>;Password=<read-token>`.

## Host access limitations

Local artifact checks restore public dependencies and exercise the showcase on loopback. A hosted deployment also needs working HTTPS ingress and DNS, OAuth resource-server validation, and end-to-end tests in the intended MCP host. A mirror setup also requires a restore check from an authorized client. See [Deployment](deployment.md) for hosting and authentication setup.

### Hosted readiness checklist

Replace `https://apps-ui.example.com/mcp` with the hosted MCP URL.

1. On the server, confirm that the loopback `/health` endpoint returns HTTP 200. For example, use `http://127.0.0.1:8080/health`.
2. Send an unauthenticated MCP POST to `https://apps-ui.example.com/mcp` and confirm HTTP 401 with an OAuth `WWW-Authenticate` challenge.
3. Fetch the protected-resource metadata URL from the challenge and confirm that it returns metadata without an interactive access prompt.
4. Initialize an authorized MCP session and confirm that `tools/list` succeeds.
5. Complete the [live host checks](deployment.md#installing-in-an-mcp-host).
