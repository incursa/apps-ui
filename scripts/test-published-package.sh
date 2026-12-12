# Copyright (c) Incursa
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

# Exercise the real comparison and retry branches with local ZIPs and no network.
set -euo pipefail
fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT
export GITHUB_OUTPUT="$fixture/output"
export published="$fixture/remote.nupkg"
make_fixture() {
  node --input-type=module -e '
    import AdmZip from "adm-zip";
    const archive = new AdmZip();
    archive.addFile("library", Buffer.from(process.argv[2]));
    archive.writeZip(process.argv[1]);
  ' "$1" "$2"
}
make_fixture "$fixture/candidate.nupkg" first
cp "$fixture/candidate.nupkg" "$published"

curl() {
  while [[ "$1" != --output ]]; do shift; done
  cp "$published" "$2"
  printf '%s' "${fixture_status:-200}"
}
dotnet() { [[ "$1 $2" == "nuget verify" ]]; }
export -f curl dotnet

check=(bash scripts/verify-published-package.sh check "$fixture/candidate.nupkg" Test 1.0.0)
"${check[@]}"
grep -Fxq 'publish=false' "$GITHUB_OUTPUT"
make_fixture "$published" "other payload"
: > "$GITHUB_OUTPUT"
if "${check[@]}"; then
  echo 'A different published payload must fail.' >&2
  exit 1
fi
test ! -s "$GITHUB_OUTPUT"
if fixture_status=503 "${check[@]}"; then
  echo 'Unavailable metadata must fail.' >&2
  exit 1
fi
test ! -s "$GITHUB_OUTPUT"
fixture_status=404 "${check[@]}"
grep -Fxq 'publish=true' "$GITHUB_OUTPUT"
