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

import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyOrder, verifyTag } from "./verify-release.mjs";

test("new stable versions must exceed every stable feed entry numerically", () => {
  assert.throws(() => verifyOrder("0.0.9", ["0.1.0", "0.0.1"]));
  assert.throws(() => verifyOrder("0.1.0", ["0.1.0"]));
  verifyOrder("0.10.0", ["0.9.0", "1.0.0-preview.1"]);
  for (const missing of [undefined, [], ["bad"], ["0.1.0-preview"], ["0.1.0", "1.0.0-..."]]) {
    assert.throws(() => verifyOrder("1.0.0", missing));
  }
  assert.throws(() => verifyOrder("1.0.0", ["1.0.0.1"]));
  verifyOrder("1.0.1", ["1.0.0.1"]);
});

test("only absent or matching annotated release tags pass", () => {
  const ref = "refs/tags/v1.0.0";
  const sha = "1".repeat(40);
  const tag = "2".repeat(40) + "\t" + ref;
  verifyTag(ref, sha, "");
  verifyTag(ref, sha, tag + "\n" + sha + "\t" + ref + "^{}\n");
  assert.throws(() => verifyTag(ref, sha, sha + "\t" + ref));
  assert.throws(() => verifyTag(ref, sha, tag + "\n" + "3".repeat(40) + "\t" + ref + "^{}"));
});
