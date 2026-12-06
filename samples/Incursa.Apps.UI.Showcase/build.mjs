import { build } from "esbuild";
await build({ entryPoints: ["Client/showcase.ts"], bundle: true, format: "esm", target: "es2022", outfile: "wwwroot/js/showcase.js", sourcemap: true, minify: true });
