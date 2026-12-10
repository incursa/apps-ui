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

import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await build({ entryPoints: ["src/index.ts"], bundle: true, format: "esm", target: "es2022", outfile: "dist/apps-ui.js", sourcemap: true, minify: true });
await build({ entryPoints: ["src/theme.ts"], bundle: true, format: "esm", target: "es2022", outfile: "dist/apps-theme.js", sourcemap: true, minify: true });
await build({ entryPoints: ["src/markdown.ts"], bundle: true, format: "esm", target: "es2022", outfile: "dist/apps-markdown.js", sourcemap: true, minify: true, legalComments: "inline" });
await build({ entryPoints: ["src/apps-ui.css"], bundle: true, outfile: "dist/apps-ui.css", sourcemap: true, minify: true });
await cp("src/tokens.css", "dist/tokens.css");
for (const dependency of ["marked", "dompurify"]) {
  await cp(new URL("../LICENSE", import.meta.resolve(dependency)), `dist/${dependency}-LICENSE.txt`);
}
