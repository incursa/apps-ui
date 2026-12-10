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

import { stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { readFile } from "node:fs/promises";
for (const [file, budget] of [["apps-ui.css", 20000], ["apps-ui.js", 12000], ["apps-markdown.js", 32000]]) {
  const path = `packages/apps-ui/dist/${file}`;
  const bytes = (await stat(path)).size;
  const gzip = gzipSync(await readFile(path)).length;
  console.log(`${path}: ${bytes} bytes (${gzip} gzip)`);
  if (gzip > budget) throw new Error(`${file} exceeded its ${budget} byte gzip budget.`);
}
