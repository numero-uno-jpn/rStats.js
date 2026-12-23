// All entries of the library in one file, from the working tree or from a commit
import { execFileSync, execSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
export function makeBundle(ROOT, out, rev) {
  let src = ROOT; mkdirSync(out, { recursive: true });
  if (rev) { src = join(out, "src-tree"); mkdirSync(src, { recursive: true }); execSync(`git -C "${ROOT}" archive ${rev} src package.json tsconfig.json | tar -x -C "${src}"`); }
  const bundle = join(out, "bundle.mjs"), all = join(out, "all.ts");
  writeFileSync(all, readdirSync(join(src, "src/entries")).filter((f) => f.endsWith(".ts")).map((f) => `export * from ${JSON.stringify(join(src, "src/entries", f))};`).join("\n"));
  execFileSync(join(ROOT, "node_modules/.bin/esbuild"), [all, "--bundle", "--format=esm", "--platform=node", `--outfile=${bundle}`, "--log-level=error"]);
  return bundle;
}
