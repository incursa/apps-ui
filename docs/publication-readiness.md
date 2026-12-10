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

The npm package `@incursa/apps-ui` and NuGet package `Incursa.Apps.UI.AspNetCore` have yet to be published on the public registries. Consumers can [build, pack, and install local artifacts](package-consumption.md). Keep `"private": true` in the publishable npm workspace until the owner approves publication.

## Workflow and secret exposure

- Forked `pull_request` workflows receive no repository secrets and use a read-only `GITHUB_TOKEN`. Check workflow triggers, permissions, and pinned dependencies before opening the repository to forks. [GitHub fork workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflows-in-forked-repositories)
- [The private NuGet release workflow](../.github/workflows/private-nuget-release.yml) uses `workflow_dispatch` and runs release jobs only on `main`. Promotion calls a reusable workflow in a private organization repository and requires a reviewer through the protected environment. A public repository cannot call the private reusable workflow. Decide whether to keep private releases in a separate private repository, move the reusable workflow to a public repository, or replace it with public registry publishing. Keep any required feed credentials in the environment or secret store. [Reusable workflow access rules](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations#access-to-reusable-workflows)
- Non-secret configuration variables printed in existing Actions run logs reveal private feed details. Review those logs and artifacts and delete the affected records or explicitly accept the exposure before changing visibility.

## Known limitations

Local protocol tests, browser tests against a simulated host, and .NET tests cover the checked-in integration. Live rendering and behavior in ChatGPT, Claude, and other MCP hosts remain unverified. Hosted ingress or tunnel setup, OAuth readiness, and authenticated private feed restore require owner validation. See the [deployment checks](deployment.md#installing-in-an-mcp-host).

## Provenance

Git history records existing work as general-purpose library maintenance. Record any future event or hackathon submission separately and identify the new commits that belong to that submission.

## Owner-only release steps

1. Complete the audit, review and delete stale merged branches as appropriate, and decide how to handle existing Actions logs and artifacts.
2. Configure protection for `main` through branch protection or a ruleset requiring PR review and passing CI checks.
3. Resolve the private release workflow's publishing path, then change repository visibility with owner approval.
4. Enable private vulnerability reporting, secret scanning and push protection, and Dependabot alerts. Verify their settings after the visibility change.
5. When public package publication is approved, remove `"private": true` from the browser package and publish the npm and NuGet artifacts through an approved workflow. Tag the release.
