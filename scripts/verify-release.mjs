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

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

function parts(value) {
  if (typeof value !== "string" || !/^\d+\.\d+\.\d+(?:\.\d+)?(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(value)) {
    throw new Error("Invalid NuGet version metadata");
  }
  return value.includes("-") ? null : value.split(".").map(BigInt);
}

export function verifyOrder(version, versions) {
  const proposed = parts(version);
  if (!proposed || proposed.length !== 3 || !Array.isArray(versions) || !versions.length) {
    throw new Error("Missing stable candidate or feed metadata");
  }
  let foundStable = false;
  for (const value of versions) {
    const stable = parts(value);
    if (!stable) continue;
    foundStable = true;
    const difference = stable.findIndex((part, i) => part !== (proposed[i] ?? 0n));
    if (difference < 0 || stable[difference] > (proposed[difference] ?? 0n)) {
      throw new Error(`New version ${version} must be above published ${value}`);
    }
  }
  if (!foundStable) throw new Error("Missing stable version history for the released package");
}

export function verifyTag(ref, sha, output) {
  if (!output.trim()) return;
  const lines = output.trim().split(/\r?\n/);
  if (lines.length !== 2 || !lines.includes(`${sha}\t${ref}^{}`) ||
      !lines.some(line => line.endsWith("\t" + ref) && /^[a-f0-9]{40}\t/.test(line))) {
    throw new Error(`Expected an annotated ${ref} pointing to ${sha}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { PACKAGE_ID, PACKAGE_VERSION, GITHUB_SHA, PUBLISH } = process.env;
  if (!["true", "false"].includes(PUBLISH)) throw new Error("Missing package comparison result");
  const ref = "refs/tags/v" + PACKAGE_VERSION;
  verifyTag(ref, GITHUB_SHA, execFileSync("git", ["ls-remote", "--tags", "origin", ref, ref + "^{}"],
    { encoding: "utf8", timeout: 30000 }));
  // Only a verified identical signed payload may bypass ordering on a retry.
  if (PUBLISH === "true") {
    const url = `https://api.nuget.org/v3-flatcontainer/${PACKAGE_ID.toLowerCase()}/index.json`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error("NuGet index returned HTTP " + response.status);
    verifyOrder(PACKAGE_VERSION, (await response.json()).versions);
  }
}
