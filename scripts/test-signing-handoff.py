"""Offline release fixtures. No live runner, signing service or feed access."""
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import textwrap
import unittest
from unittest.mock import patch
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
SIGNING = ROOT / ".github/signing"
WORKFLOW = (ROOT / ".github/workflows/nuget-release.yml").read_text(encoding="utf-8")


def load_script(name):
    spec = importlib.util.spec_from_file_location(name, SIGNING / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


guard = load_script("producer_guard")
prepare = load_script("prepare-nuget")


def archive(files):
    data = io.BytesIO()
    with ZipFile(data, "w") as bundle:
        for name, content in files.items():
            bundle.writestr(name, content)
    return data.getvalue()


def sha(data):
    return hashlib.sha256(data).hexdigest()


class ReleaseHandoff(unittest.TestCase):
    def setUp(self):
        self.policy = guard.read_profile(SIGNING / "producer-profile.json")
        self.event = {
            "repository": {"full_name": "incursa/apps-ui", "id": 1483752219, "private": False,
                           "fork": False, "default_branch": "main"},
            "inputs": {"sign_only": "true", "request_signed_promotion": "false", "package_version": "1.2.3"},
        }
        self.env = {
            "GITHUB_REPOSITORY": "incursa/apps-ui", "GITHUB_REPOSITORY_ID": "1483752219",
            "GITHUB_EVENT_NAME": "workflow_dispatch", "GITHUB_RUN_ATTEMPT": "1",
            "GITHUB_REF": "refs/heads/main", "GITHUB_REF_PROTECTED": "true",
            "GITHUB_WORKFLOW_REF": "incursa/apps-ui/.github/workflows/nuget-release.yml@refs/heads/main",
            "GITHUB_SHA": "a" * 40, "GITHUB_WORKFLOW_SHA": "a" * 40, "GITHUB_RUN_ID": "123",
            "SOURCE_ARTIFACT": "456", "SOURCE_DIGEST": "b" * 64, "SIGNED_ONLY": "true",
            "PACKAGE_ID": "Incursa.Apps.UI.AspNetCore", "REQUESTED_VERSION": "1.2.3",
            "SIGN_ONLY": "true", "PROMOTION": "false",
        }

    def test_workflow_keeps_validation_and_has_no_direct_publisher(self):
        self.assertIn("  pull_request:", WORKFLOW)
        self.assertIn("  push:\n    branches: [main]", WORKFLOW)
        for command in ("verify-published-package.sh check", "node scripts/verify-release.mjs",
                        "npm run test:showcase-artifacts", "verify:nuget-package"):
            self.assertIn(command, WORKFLOW)
        for forbidden in ("dotnet nuget push", "NuGet/login", "contents: write", "git push", "git tag"):
            self.assertNotIn(forbidden, WORKFLOW)
        steps = ["sha256sum --strict --check .github/signing/producer-guard.sha256",
                 "prepare-nuget.py", "id: request", "uses: actions/attest@",
                 "producer_guard.py candidate", "Record operator handoff", "request-signed-promotion:"]
        positions = [WORKFLOW.index(step) for step in steps]
        self.assertEqual(positions, sorted(positions))
        approval = WORKFLOW.split("  request-signed-promotion:", 1)[1]
        self.assertNotIn("environment:", approval)
        for clause in ("needs: construct-nuget", "permissions: {}",
                       "outputs.profile == 'nuget-inside-out-v1'", "outputs.destination == 'public'",
                       "outputs.mode == 'request-signed-promotion'"):
            self.assertIn(clause, approval)

    def test_policy_files_match_reviewed_hashes(self):
        files = set()
        for line in (SIGNING / "producer-guard.sha256").read_text(encoding="utf-8").splitlines():
            digest, path = line.split()
            self.assertEqual(sha((ROOT / path).read_bytes()), digest)
            files.add(path)
        self.assertEqual(files, {".github/signing/producer_guard.py", ".github/signing/producer-profile.json"})

    def test_workflow_version_step(self):
        # Exercise the actual event guard, including the ordinary PR path.
        shell = WORKFLOW.split("id: version", 1)[1].split("run: |\n", 1)[1].split("\n  validate:", 1)[0]
        for changes, allowed in [
            ({"GITHUB_EVENT_NAME": "pull_request", "SIGNED_ONLY": "", "SIGN_ONLY": ""}, True),
            ({"GITHUB_EVENT_NAME": "push", "SIGNED_ONLY": "", "SIGN_ONLY": ""}, True),
            ({}, True), ({"SIGN_ONLY": "false", "PROMOTION": "true"}, True),
            ({"SIGN_ONLY": "false"}, False), ({"PROMOTION": "true"}, False),
            ({"SIGNED_ONLY": ""}, False), ({"GITHUB_REF": "refs/tags/v1.2.3"}, False),
            ({"GITHUB_REF_PROTECTED": "false"}, False), ({"GITHUB_RUN_ATTEMPT": "2"}, False),
            ({"REQUESTED_VERSION": "1.2.3-preview"}, False),
        ]:
            with self.subTest(changes=changes), tempfile.TemporaryDirectory() as tmp:
                output = Path(tmp) / "outputs"
                env = {**os.environ, **self.env, **changes, "GITHUB_OUTPUT": output.as_posix()}
                result = subprocess.run(["bash", "-euo", "pipefail", "-c", textwrap.dedent(shell)],
                                        cwd=ROOT, env=env, capture_output=True, text=True)
                self.assertEqual(result.returncode == 0, allowed, result.stderr)
                self.assertEqual(output.exists(), allowed)

    def make_request(self, *, omit_assembly=False, wrong_destination=False):
        identity = self.env["PACKAGE_ID"]
        filename = f"{identity}.1.2.3.nupkg"
        files = {
            identity + ".nuspec": f"<package><metadata><id>{identity}</id><version>1.2.3</version></metadata></package>",
            f"lib/net8.0/{identity}.dll": b"fixture-net8",
        }
        if not omit_assembly:
            files[f"lib/net10.0/{identity}.dll"] = b"fixture-net10"
        package = archive(files)
        qualified = {
            "schemaVersion": 2, "feed": "https://api.nuget.org/v3/index.json", "artifactKind": "nuget-packages",
            "sourceRepository": self.env["GITHUB_REPOSITORY"], "sourceCommitSha": self.env["GITHUB_SHA"],
            "releaseVersion": "1.2.3", "artifacts": [{"file": filename, "sha256": sha(package),
                "metadata": {"packageId": identity, "packageVersion": "1.2.3"}}],
        }
        with tempfile.TemporaryDirectory() as tmp, patch.dict(prepare.ENV, self.env):
            root = Path(tmp)
            (root / filename).write_bytes(package)
            (root / prepare.MANIFEST).write_text(json.dumps(qualified), encoding="utf-8")
            target = root / "candidate"
            prepare.prepare(root, target, "nuget-packages", [identity], guard.MAX_BYTES)
            if wrong_destination:
                path = target / prepare.MANIFEST
                manifest = json.loads(path.read_bytes())
                manifest["artifactMetadata"]["publicationDestination"] = "private"
                path.write_text(json.dumps(manifest), encoding="utf-8")
            return archive({p.name: p.read_bytes() for p in target.iterdir()})

    def check_request(self, *, run=123, **options):
        data = self.make_request(**options)
        record = {
            "id": 456, "name": "candidate-nuget-123-1", "expired": False, "size_in_bytes": len(data),
            "digest": "sha256:" + sha(data),
            "workflow_run": {"id": run, "head_sha": self.env["GITHUB_SHA"], "head_branch": "main",
                             "repository_id": 1483752219, "head_repository_id": 1483752219},
        }
        responses = {"repos/incursa/apps-ui/actions/artifacts/456": json.dumps(record).encode(),
                     "repos/incursa/apps-ui/actions/artifacts/456/zip": data}
        with patch.object(guard, "api", side_effect=responses.__getitem__):
            return guard.candidate(self.policy, self.event, {**self.env, "SOURCE_DIGEST": sha(data)})

    def test_sign_only_and_public_review_are_distinct(self):
        self.assertEqual(self.check_request(), {"version": "1.2.3", "mode": "sign-only",
                                              "destination": "sign-only", "profile": "nuget-inside-out-v1"})
        self.event["inputs"].update(sign_only="false", request_signed_promotion="true")
        self.env.update(SIGN_ONLY="false", PROMOTION="true")
        self.assertEqual(self.check_request(), {"version": "1.2.3", "mode": "request-signed-promotion",
                                              "destination": "public", "profile": "nuget-inside-out-v1"})

    def test_ineligible_candidates(self):
        for changes in ({"run": 789}, {"wrong_destination": True}, {"omit_assembly": True}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                self.check_request(**changes)
        for key, value in (("GITHUB_EVENT_NAME", "pull_request"), ("GITHUB_REF", "refs/tags/v1.2.3"),
                           ("SOURCE_DIGEST", ""), ("SOURCE_ARTIFACT", ""), ("SIGNED_ONLY", "false"),
                           ("GITHUB_WORKFLOW_SHA", "c" * 40), ("GITHUB_RUN_ATTEMPT", "2")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                guard.dispatch(self.policy, self.event, {**self.env, key: value})
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "producer-profile.json"
            with self.assertRaises(FileNotFoundError):
                guard.read_profile(path)
            path.write_text(json.dumps({**self.policy, "profile": "outer-only"}), encoding="utf-8")
            with self.assertRaises(ValueError):
                guard.read_profile(path)


if __name__ == "__main__":
    unittest.main()
