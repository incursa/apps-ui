# Package consumption

## Install an exact version

Use the version from the artifact filename or release manifest for the package you are installing. Replace `<version>` in the commands with that version.

- **npm tarball** (`@incursa/apps-ui`, `incursa-apps-ui-<version>.tgz`). In a clean npm project, run `npm install --save-exact '@incursa/apps-ui@<version>'` after configuring your authorized registry, or install the tarball as shown below.
- **NuGet package** (`Incursa.Apps.UI.AspNetCore`, `Incursa.Apps.UI.AspNetCore.<version>.nupkg`). In a clean ASP.NET Core project, add a package reference and restore with the intended source configuration. The brackets pin both bounds of the NuGet version range.

```sh
dotnet add package Incursa.Apps.UI.AspNetCore --version '[<version>]' --no-restore
dotnet restore --configfile NuGet.Config
```

For a private npm registry, use a scope mapping and supply the token through a CI or user secret. Replace the example registry with the owner-provided URL.

```ini
@incursa:registry=https://npm.example.com/
//npm.example.com/:_authToken=${INCURSA_NPM_READ_TOKEN}
```

For a private NuGet feed, use the configuration below with the source and mapping key `incursa` in place of `local` and the owner-provided URL in place of the artifact path, for example `https://nuget.example.com/v3/index.json`. Supply the credential through the CI or user environment variable `NuGetPackageSourceCredentials_incursa` using the format `Username=<feed-read-user>;Password=<feed-read-token>`.

## Local artifact fallback

From the repository root, build and pack the two artifacts. Create the `artifacts` directory first if it does not exist.

```sh
npm run build
npm pack -w @incursa/apps-ui --pack-destination artifacts
dotnet pack src/Incursa.Apps.UI.AspNetCore/Incursa.Apps.UI.AspNetCore.csproj -c Release -o artifacts
```

From a clean npm project, install the exact tarball by path.

```sh
npm install --save-exact '/path/to/apps-ui/artifacts/incursa-apps-ui-<version>.tgz'
```

In the clean ASP.NET Core project, save the following as `NuGet.Config`, replace the local path with the absolute path to your `artifacts` folder, and use the exact-version NuGet install commands above. The more specific `Incursa.*` mapping routes those packages exclusively to the local folder. NuGet uses nuget.org for public dependencies. To verify the source of a previously installed version, set `NUGET_PACKAGES` to a new, empty directory before restoring.

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="local" value="/path/to/apps-ui/artifacts" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="local"><package pattern="Incursa.*" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
</configuration>
```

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

The [manual private NuGet release workflow](../.github/workflows/private-nuget-release.yml) includes `release-manifest.json` with the uploaded package. Match the package filename, ID, version, and SHA-256 against the manifest and use its source commit to identify what was packed. The workflow packages the NuGet artifact before the protected promotion job.

With repository read access, list workflow runs and inspect the status and jobs for the run you intend to check. The environments API lists configured environments and their protection rules. These commands are read-only.

```sh
gh run list --repo '<owner>/<repo>' --workflow private-nuget-release.yml
gh run view '<run-id>' --repo '<owner>/<repo>'
gh api 'repos/<owner>/<repo>/environments'
```

## Host access limitations

Local artifact checks can restore public dependencies and exercise the showcase over loopback. They do not verify the following.

- Private feed reachability and restore with real credentials.
- Protected-environment approval and package promotion.
- Tunnel, DNS, and identity-provider configuration.
- Hosted readiness behind Cloudflare Tunnel and OAuth resource-server validation.
- Real ChatGPT or other MCP host behavior.

## Owner-required actions

- Approve the protected environment when running the manual release workflow.
- Provision private feed read credentials as CI or user secrets.
- Set up the host, tunnel, DNS route, and OAuth application using the deployment guide. [Linux LXC](deployment.md#linux-lxc), [WorkOS AuthKit and Connect](deployment.md#workos-authkit-and-connect), [Cloudflare Tunnel](deployment.md#cloudflare-tunnel).
- Run the hosted readiness checks below, then complete the [real-host checklist](deployment.md#private-chatgpt-installation).

### Hosted readiness checklist

Use the hosted MCP URL in place of `https://apps-ui.example.com/mcp`.

1. From the host, confirm its loopback `/health` endpoint returns HTTP 200, using `http://127.0.0.1:8080/health` as the example.
2. Send an unauthenticated MCP POST to `https://apps-ui.example.com/mcp` and confirm HTTP 401 with an OAuth `WWW-Authenticate` challenge.
3. Follow the protected-resource metadata URL from the challenge and confirm it returns metadata without an interactive access challenge.
4. Use an authorized MCP session to initialize and confirm `tools/list` succeeds.
