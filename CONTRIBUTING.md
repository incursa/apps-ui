# Contributing

The browser package supports Node.js 20 or later. For repository checks, use Node.js 22.12 or later (Node.js 24 is supported), the .NET 10 SDK, and Git. The browser test dependencies require Node.js 22.12 or later.

```sh
git clone https://github.com/incursa/apps-ui.git
cd apps-ui
npm ci
npm run verify
dotnet restore Incursa.Apps.UI.slnx
dotnet build Incursa.Apps.UI.slnx -c Release --no-restore
npx playwright install chromium
npm run test:browser
dotnet test Incursa.Apps.UI.slnx -c Release --no-build
```

Ubuntu CI uses `npx playwright install --with-deps chromium` to install system dependencies too. The visual snapshot suite uses the Windows Chromium baselines.

## Code and documentation

- Keep the browser package framework-independent and free of a React runtime dependency. Prefer semantic HTML and CSS, and use custom elements for behavior that native HTML cannot provide consistently.
- Keep MCP protocol and host-extension contracts outside the visual package. The ASP.NET Core integration may use the official MCP Apps package and Incursa's separate OpenAI MCP extensions package.
- Keep the OpenAI MIT attribution when adapting design tokens or component behavior. Describe the Incursa components as independently maintained.
- Start each hand-written C#, Razor, TypeScript, JavaScript, and CSS source file with the Incursa Apache-2.0 header. Copy the appropriate comment form from a neighboring file and run `npm run lint:headers`. Keep third-party notices intact.
- Treat C# compiler and analyzer warnings as errors. Resolve diagnostics in the code and document any exceptions locally.
- Keep repository documentation useful across releases. Record validation results, pull request details, and rollout status in the pull request or project tracker.
- Package, plugin, and deployment publication requires explicit owner authorization.

## Pull requests

Open a focused pull request with a description of the change and the checks you ran. Use synthetic data in code, tests, issues, and pull requests. Keep credentials, private contact information, real host details, and tenant or organization identifiers out of submissions.

The repository ruleset requires pull requests into `main`. The `build-test-pack` and `visual-regression` checks must pass before merging.

Contributions are licensed under Apache-2.0 under Section 5 of the [Apache License](LICENSE). Submit the change through a pull request without a required DCO sign-off. To report a vulnerability, follow the [security policy](SECURITY.md).

## NuGet releases

Maintainers dispatch **Validate and request signed NuGet packages** from protected `main` with a stable `package_version` in `x.y.z` form. Choose exactly one of `sign_only` or `request_signed_promotion`. The producer validates and attests the candidate. Only the separate signing and promotion process can authorize a public release. Keep `@incursa/apps-ui` marked `"private": true`. See [publication readiness](docs/publication-readiness.md) for the required evidence and approvals.
