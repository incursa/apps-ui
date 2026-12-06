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
