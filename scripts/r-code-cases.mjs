// Writes the R code that rCode gives for the calls of test/helpers/rCodeCases.ts to oracle/_r-code-cases.R, which
// oracle/r-code.R runs:
//
//   node scripts/r-code-cases.mjs && npm run oracle -- r-code
//
// Run both after changing the code rCode writes or the cases; test/rCode.test.ts fails until then.
// Written for rStats.js (no ported code).

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "r-code-"));
try {
  const outfile = join(dir, "cases.mjs");
  await build({
    entryPoints: [join(root, "test/helpers/rCodeCases.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile,
  });
  const { R_CODE_CASES, rCodeCasesFile } = await import(pathToFileURL(outfile).href);
  writeFileSync(join(root, "oracle/_r-code-cases.R"), rCodeCasesFile());
  console.log(`oracle/_r-code-cases.R: ${R_CODE_CASES.length} cases`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
