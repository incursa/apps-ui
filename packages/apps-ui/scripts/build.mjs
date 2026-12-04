import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await build({ entryPoints: ["src/index.ts"], bundle: true, format: "esm", target: "es2022", outfile: "dist/apps-ui.js", sourcemap: true, minify: true });
await build({ entryPoints: ["src/apps-ui.css"], bundle: true, outfile: "dist/apps-ui.css", sourcemap: true, minify: true });
await cp("src/tokens.css", "dist/tokens.css");
