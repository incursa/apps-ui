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

set -euo pipefail

mode="${1:-}"
if [[ $# != 4 || ! "$mode" =~ ^(check|warn|wait)$ || ! -f "$2" ]]; then
  echo 'Usage: bash scripts/verify-published-package.sh <check|warn|wait> <candidate.nupkg> <package-id> <version>' >&2
  exit 1
fi

expected="$2"
package_id="$3"
version="$4"
id_lower="${package_id,,}"
url="https://api.nuget.org/v3-flatcontainer/$id_lower/$version/$id_lower.$version.nupkg"
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT
actual="$temp_dir/published.nupkg"

payload_hashes() {
  local package="$1" directory="$2"
  unzip -qq "$package" -d "$directory"
  # Signing adds a signature and relationship. Packing can rename the generated core-properties part.
  rm -f "$directory/.signature.p7s" "$directory/_rels/.rels"
  rm -rf "$directory/package/services/metadata/core-properties"
  (cd "$directory" && find . -type f -print0 | sort -z | xargs -0 sha256sum)
}

for attempt in {1..60}; do
  status="$(curl --silent --show-error --connect-timeout 10 --max-time 30 --retry 3 \
    --output "$actual" --write-out '%{http_code}' "$url")"
  case "$status" in
    200)
      dotnet nuget verify "$actual" --all
      payload_hashes "$expected" "$temp_dir/expected" > "$temp_dir/expected.sha256"
      payload_hashes "$actual" "$temp_dir/actual" > "$temp_dir/actual.sha256"
      if diff -u "$temp_dir/expected.sha256" "$temp_dir/actual.sha256"; then
        echo "Verified signature and matching payload for $package_id $version on nuget.org."
        if [[ "$mode" == check && -n "${GITHUB_OUTPUT:-}" ]]; then
          echo 'publish=false' >> "$GITHUB_OUTPUT"
        fi
        exit 0
      elif [[ $? != 1 ]]; then
        exit 1
      fi
      message="$package_id $version exists on nuget.org with a different payload. Bump the version before releasing."
      if [[ "$mode" == warn ]]; then
        echo "::warning title=NuGet version already published::$message"
        exit 0
      fi
      echo "$message" >&2
      exit 1
      ;;
    404)
      if [[ "$mode" != wait ]]; then
        echo "$package_id $version is not published on nuget.org."
        if [[ "$mode" == check && -n "${GITHUB_OUTPUT:-}" ]]; then
          echo 'publish=true' >> "$GITHUB_OUTPUT"
        fi
        exit 0
      fi
      ;;
    *)
      echo "Could not inspect $package_id $version on nuget.org (HTTP $status)." >&2
      exit 1
      ;;
  esac
  if [[ "$attempt" != 60 ]]; then
    sleep 10
  fi
done

echo "$package_id $version is not visible on nuget.org." >&2
exit 1
