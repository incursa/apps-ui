import { stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { readFile } from "node:fs/promises";
for (const file of ["packages/apps-ui/dist/apps-ui.css", "packages/apps-ui/dist/apps-ui.js"]) {
  const bytes = (await stat(file)).size; const gzip = gzipSync(await readFile(file)).length;
  console.log(`${file}: ${bytes} bytes (${gzip} gzip)`);
  if (file.endsWith(".js") && gzip > 12000) throw new Error("JavaScript gzip budget exceeded (12 KB).");
  if (file.endsWith(".css") && gzip > 20000) throw new Error("CSS gzip budget exceeded (20 KB).");
}
