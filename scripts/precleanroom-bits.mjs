// Records the results of the code before its clean-room rewrite (experiments/precleanroom-log.md) for the cases of
// test/helpers/precleanroomCases.ts, one group at a time, into test/fixtures/precleanroom-bits.json (the groups
// already recorded are kept). Run on the commit before the group is rewritten:
//
//   npx esbuild scripts/precleanroom-bits.mjs --bundle --platform=node --format=esm --outfile=$TMP/pcr-bits.mjs &&
//     node $TMP/pcr-bits.mjs test/fixtures/precleanroom-bits.json G1
//
// Written for rStats.js.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { arch, platform } from "node:process";
import { outcome, precleanroomCases } from "../test/helpers/precleanroomCases.ts";

const [file, group] = process.argv.slice(2);
if (!file || !group) throw new Error("usage: precleanroom-bits.mjs <fixture> <group>");
const fixture = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { groups: {} };
const cases = precleanroomCases().filter((c) => c.group === group);
if (cases.length === 0) throw new Error(`no cases in group ${group}`);
const results = {};
for (const c of cases) {
  if (c.name in results) throw new Error(`duplicate case ${c.name}`);
  results[c.name] = outcome(c.run);
}
let commit = "";
try {
  commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
} catch {}
fixture.groups[group] = { commit, platform: `${platform}-${arch}`, node: process.version, results };
writeFileSync(file, JSON.stringify(fixture) + "\n");
console.log(`${group}: ${cases.length} cases from ${commit} (${platform}-${arch})`);
