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

import { cp, mkdir } from "node:fs/promises";
const source = new URL("../packages/apps-ui/dist/", import.meta.url);
const target = new URL("../src/Incursa.Apps.UI.AspNetCore/wwwroot/apps-ui/", import.meta.url);
await mkdir(target, { recursive: true });
for (const file of [
  "apps-ui.css", "apps-ui.css.map", "apps-ui.js", "apps-ui.js.map", "tokens.css",
  "apps-markdown.js", "apps-markdown.js.map", "marked-LICENSE.txt", "dompurify-LICENSE.txt",
]) await cp(new URL(file, source), new URL(file, target));
