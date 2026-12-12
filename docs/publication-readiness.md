# Publication readiness

## Scope of public content

Before changing repository visibility, review all branches, tags, PR refs and their reachable history, including commit messages and author metadata. Existing issues, pull requests, comments, attachments, Actions logs, and retained artifacts also become visible. Review releases and their attached files. [GitHub visibility guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)

## Secret and private-data audit

Use an authorized mirror in a restricted directory. Explicitly fetch pull request refs and record which refs were available. Repeat from a fresh mirror before the visibility change and after any remediation.

```sh
umask 077
audit_dir="$(mktemp -d)"
git clone --mirror https://git.example.com/owner/repository.git "$audit_dir/repository.git"
cd "$audit_dir/repository.git"
git ls-remote origin 'refs/pull/*'
git fetch origin '+refs/pull/*:refs/pull/*'
git for-each-ref --format='%(refname)'
gitleaks git --redact --log-opts='--all' . > "$audit_dir/gitleaks.log" 2>&1
trufflehog git "file://$PWD" --no-verification --json > "$audit_dir/trufflehog.json"
```

Check that both scans completed and investigate findings, including unverified results. Keep scanner output in restricted storage. If the remote advertises PR refs and the fetch fails, resolve access and repeat before treating the scan as complete. [Gitleaks](https://github.com/gitleaks/gitleaks) · [TruffleHog Git scanning](https://github.com/trufflesecurity/trufflehog/blob/main/pkg/sources/git/README.md)

- Use targeted searches over all refs and historical diffs for hosts, feed URLs, email addresses, tenant and organization identifiers, and deployment identifiers. Use `git log --all --full-history -m -G '<pattern>'` for historical changes and `git log --all --format='%an <%ae> %cn <%ce>'` for author and committer metadata.
- Inspect Actions logs and downloaded artifacts for those same values, including generated manifests and configuration. Review existing issues and pull requests with their comments and attachments.
- Revoke or rotate exposed credentials and resolve sensitive historical content before changing visibility. Record the audit scope, findings, and resolutions in an access-controlled review.

## Licensing

- Confirm that [LICENSE](../LICENSE), [NOTICE](../NOTICE), and [third-party notices](../THIRD-PARTY-NOTICES.md) cover the source and checked-in assets. Verify Apache-2.0 license metadata and included notices in both locally packed artifacts.
- Apache-2.0 permits redistribution alongside MIT components and dual-licensed Apache-2.0/MPL-2.0 components used under Apache-2.0. Retain the applicable copyright and license notices.
- The CC BY 2.0 showcase image requires attribution. Preserve the author, source, license, and resize disclosure shown in the gallery and third-party notices.

## Public-consumer path

Consumers install released versions of `Incursa.Apps.UI.AspNetCore` from nuget.org or build and pack a NuGet artifact locally. Keep `"private": true` for `@incursa/apps-ui` because npm publication is out of scope. Consumers can use the browser tarball from `npm pack` or the Razor library's static web assets. [Package consumption](package-consumption.md)

## Release workflow

The [release workflow](../.github/workflows/nuget-release.yml) validates pull requests and pushes to `main`. It has no upload path to nuget.org and cannot create release tags. Signing requests require the first attempt of a manual dispatch from protected `main` with `SIGNED_RELEASES_ONLY=true`. A missing setting stops the request.

The producer checks the reviewed guard and public profile against [their SHA-256 pins](../.github/signing/producer-guard.sha256). After attesting the archive, it downloads the exact artifact by ID and checks the repository, run, commit, digest, package identity, target assemblies and requested destination. The required profile is `nuget-inside-out-v1`. Its presence establishes candidate eligibility only. The separate signing service must independently verify the attestation and all required approvals.

When refreshing the guard, copy the reviewed script and this repository's profile byte for byte from the same approved source revision. Review the pins together with the workflow. Run `python3 -I -B scripts/test-signing-handoff.py` with Python 3.11 or later and Bash to check the producer without contacting a feed or signing service.

## Release identity and provenance

Nuget.org is the only supported feed and the authoritative source for `Incursa.Apps.UI.AspNetCore`. A package ID and version identify exactly one immutable payload. Never reuse a published version for a different payload on any feed, or replace or delete a published version to resolve a collision.

The authoritative `0.1.0` is the nuget.org package built from commit `286f88768b7c386433015fed106122197a2b3277` and tagged `v0.1.0`. Before the repository went public, a different `0.1.0` was published to a now-retired private feed. The next public release must use a version greater than `0.1.0`. If you ever configured the retired feed, remove cached copies of this package from the NuGet global packages folder, clear the HTTP cache with `dotnet nuget locals http-cache --clear`, and regenerate any lock files that recorded the earlier package. Map the exact package ID exclusively to nuget.org in your `NuGet.Config` and move to the next public release when available. [NuGet package source mapping](https://learn.microsoft.com/en-us/nuget/consume-packages/package-source-mapping)

To verify a release artifact, check `sourceRepository`, `sourceCommitSha`, `releaseVersion`, `feed`, and the package ID and version in `release-manifest.json`. Compute the original `.nupkg` SHA-256 and match it with `artifacts[].sha256`. Manifest schema version 2 also records `dependencyGroups` from the nuspec and `resolvedDependencyGraph` with versions, dependency edges, and content hashes from clean restores for `net8.0` and `net10.0`. To generate this dependency evidence for a local candidate, run `npm run --silent verify:nuget-package -- /path/to/candidate.nupkg` with .NET 10 and the repository npm dependencies installed. Use the filename produced by `dotnet pack`.

Run `dotnet nuget verify <downloaded.nupkg> --all` to check NuGet signatures. For a payload comparison use `bash scripts/verify-published-package.sh check <signed.nupkg> Incursa.Apps.UI.AspNetCore <version>` with the final signed package. The comparison excludes the signature and generated package relationship and core-properties parts. Check the original author signature separately. A manual dispatch stops if a version exists with a different payload. Pull requests and pushes to `main` receive a warning to bump the version before releasing.

## Repository policy

- Maintain the ruleset for `main`. It requires a pull request with zero required approvals and passing `build-test-pack` and `visual-regression` checks. It blocks force pushes and branch deletion.
- Keep secret scanning with push protection and Dependabot alerts and security updates enabled. Enable private vulnerability reporting immediately after the repository becomes public. The reporting instructions in `SECURITY.md` depend on it. Verify all these settings after the visibility change.
- Keep forked `pull_request` workflows on a read-only `GITHUB_TOKEN` without repository secrets. Review workflow triggers, permissions, and pinned dependencies when changing them. [GitHub fork workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflows-in-forked-repositories)

## Known limitations

Local protocol tests, browser tests against a simulated host, and .NET tests cover the checked-in integration. Live rendering and behavior in ChatGPT, Claude, and other MCP hosts remain unverified. Hosted ingress or tunnel setup and OAuth readiness require owner validation. [Deployment checks](deployment.md#installing-in-an-mcp-host)

## Provenance

Git history records existing work as general-purpose library maintenance. Record any future event or hackathon submission separately and identify the new commits that belong to that submission.

## Owner-only release steps

1. Confirm that the producer's `public-nuget-publish` environment requires a reviewer. Choose an unused stable version above all stable versions on the feed. The workflow checks the remote release tag and version history. Conflicting or lightweight tags and missing lookup evidence block qualification. Only an identical signature-verified payload skips ordering on a retry.
2. Dispatch **Validate and request signed NuGet packages** with exactly one mode. Use `sign_only` for verification without publication. A sign-only result cannot be promoted. For an authorized release, use `request_signed_promotion` and review the attested candidate in the protected environment.
3. Wait for the entire producer run to succeed before forwarding the summary's candidate reference. Approval here permits separate review of that candidate for the public destination only.
4. Require independent final evidence tied to the same source run, attempt, commit, artifact digest, version, profile and public destination. Verify both embedded assembly signatures for `net8.0` and `net10.0`, the package author signature, trusted timestamps and the exact final package digest. An unsigned build, an outer signature alone or missing evidence must stop promotion.
5. Keep destination approval separate. Reconcile the downloaded package and retained author signature after repository countersigning. Record success only against the verified final result. For partial uploads, reconcile those same signed bytes through the promotion process.
