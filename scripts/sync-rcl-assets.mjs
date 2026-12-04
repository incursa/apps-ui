import { cp, mkdir } from "node:fs/promises";
const source = new URL("../packages/apps-ui/dist/", import.meta.url);
const target = new URL("../src/Incursa.Apps.UI.AspNetCore/wwwroot/apps-ui/", import.meta.url);
await mkdir(target, { recursive: true });
for (const file of ["apps-ui.css", "apps-ui.css.map", "apps-ui.js", "apps-ui.js.map", "tokens.css"]) await cp(new URL(file, source), new URL(file, target));
