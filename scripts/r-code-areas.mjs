// Writes the R code that rCode gives for the cases of an area (test/helpers/rcode/<area>.ts) to
// oracle/_r-code-<area>.R, and oracle/r-code-<area>.R that runs it:
//
//   node scripts/r-code-areas.mjs [area ...] && npm run oracle -- r-code-<area> ...
//
// Without a name: every area. Run both after changing the code rCode writes or the cases; test/rCodeAreas.test.ts
// fails until then.
// Written for rStats.js (no ported code).

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "r-code-"));
try {
  const outfile = join(dir, "areas.mjs");
  await build({ entryPoints: [join(root, "test/helpers/rcode/index.ts")], bundle: true, format: "esm", platform: "node", outfile });
  const { AREAS, areaFile } = await import(pathToFileURL(outfile).href);
  const wanted = process.argv.slice(2);
  const unknown = wanted.find((name) => !AREAS.some((a) => a.name === name));
  if (unknown !== undefined) throw new Error(`no area '${unknown}': ${AREAS.map((a) => a.name).join(", ")}`);
  for (const area of AREAS.filter((a) => wanted.length === 0 || wanted.includes(a.name))) {
    writeFileSync(join(root, `oracle/_r-code-${area.name}.R`), areaFile(area));
    const runner = join(root, `oracle/r-code-${area.name}.R`);
    if (!existsSync(runner)) writeFileSync(runner, `${area.platform === undefined ? "" : `# oracle-platform: ${area.platform}\n`}${area.image === undefined ? "" : `# oracle-image: ${area.image}\n`}# The R code of rCode for the cases of test/helpers/rcode/${area.name}.ts (scripts/r-code-areas.mjs).\narea <- "${area.name}"\nsource("/oracle/_r-code-area.R")\n`);
    console.log(`oracle/_r-code-${area.name}.R: ${area.cases.length} cases`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
