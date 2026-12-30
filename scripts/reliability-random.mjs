// Writes reliability/random.json, the counts of the random comparison with R (differential fuzzing), from the records of
// the tool, a repository of its own (rstats-fuzz: records/runs.json, written by its ops/totals.sh, and config/ledger.json).
// scripts/reliability.mjs makes the block `random` of docs/reliability.md from it. At each release, after ops/totals.sh:
//
//   node scripts/reliability-random.mjs <folder of rstats-fuzz> <version of rStats.js>
import { readFileSync, writeFileSync } from "node:fs";

const [folder, version] = process.argv.slice(2);
if (folder === undefined || !/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  console.error("usage: node scripts/reliability-random.mjs <folder of rstats-fuzz> <version>");
  process.exit(1);
}
const json = (p) => JSON.parse(readFileSync(`${folder}/${p}`, "utf8"));
const { read, runs } = json("records/runs.json");
const functions = {};
for (const run of Object.values(runs)) {
  for (const [name, v] of Object.entries(run.functions)) {
    const f = (functions[name] ??= { run: 0, compared: 0, unexplained: 0 });
    for (const key of Object.keys(f)) f[key] += v[key] ?? 0;
  }
}
const total = { run: 0, compared: 0, unexplained: 0 };
for (const f of Object.values(functions)) for (const key of Object.keys(total)) total[key] += f[key];
// the kinds of differences: those of the comparison with R; the checks without R ("meta | ...") apart
const kinds = { r: 0, tie: 0, fault: 0, tool: 0, open: 0 }, withoutR = { ...kinds };
for (const [name, v] of Object.entries(json("config/ledger.json"))) (name.startsWith("meta |") ? withoutR : kinds)[v.status]++;
writeFileSync(new URL("../reliability/random.json", import.meta.url), `${JSON.stringify({
  about: "Counts of the random comparison with R over all runs and versions; written by scripts/reliability-random.mjs. unexplained: before they were judged.",
  read, version, runs: Object.keys(runs).length, total, kinds, withoutR,
  functions: Object.fromEntries(Object.entries(functions).sort(([a], [b]) => a.localeCompare(b))),
}, null, 1)}\n`);
console.log(read, total, kinds, withoutR);
