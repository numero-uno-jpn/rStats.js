// Writes reliability/random.json, the counts of the random comparison with R (differential fuzzing), from the records of
// the tool, a repository of its own (rstats-fuzz: records/runs.json, written by its ops/totals.sh, and config/ledger.json).
// scripts/reliability.mjs makes the block `random` of docs/reliability.md from it. At each release, after ops/totals.sh
// and tools/reached-by-release.mjs there (a new release also in WIDENED of scripts/reliability.mjs):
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
// the runs by the release that repaired what they found: a run on 1.49.2 led to 1.49.3, one on 1.52.1 or on the versions
// under development after it ("v1.52.1-fix-...") to 1.52.2. `tested` is set for a release's own code: nothing to repair yet
const LED_TO = [["v1.52.2-fix-fdb725cda", null, "1.52.3"], ["v1.52.2", "1.52.3"], ["v1.52.1", "1.52.2"], ["v1.52.0", "1.52.1"], ["v1.51.1", "1.52.0"], ["w-1.51", "1.51.0"],
  ["w-1.50", "1.50.0"], ["1.49.3", "1.50.0"], ["1.49.2", "1.49.3"]];
const batches = [];
for (const run of Object.values(runs).sort((a, b) => a.started.localeCompare(b.started))) {
  const led = LED_TO.find(([start]) => run.version.startsWith(start));
  if (led === undefined) throw new Error(`version ${run.version}: add it to LED_TO`);
  const [, release, tested] = led;
  let b = batches.find((e) => e.release === release && e.tested === (tested ?? null));
  if (b === undefined) batches.push(b = { release, tested: tested ?? null, from: run.started.slice(0, 10), runs: 0, functions: [], run: 0, compared: 0 });
  b.runs++;
  for (const [name, v] of Object.entries(run.functions)) {
    if (!b.functions.includes(name)) b.functions.push(name);
    b.run += v.run ?? 0;
    b.compared += v.compared ?? 0;
  }
}
// the functions that the cases called at the end of each batch (records/reached.json, by tools/reached-by-release.mjs there)
const reached = json("records/reached.json");
for (const b of batches) {
  b.sets = b.functions.length;
  const now = reached[b.release ?? b.tested]?.functions;
  if (now === undefined) throw new Error(`records/reached.json: no release ${b.release ?? b.tested}`);
  const before = reached[batches[batches.indexOf(b) - 1]?.release]?.functions;
  b.functions = now.length;
  // (null: the first batch)
  b.added = b.tested ? [] : before === undefined ? null : now.filter((f) => !before.includes(f));
}
// the kinds of differences: those of the comparison with R; the checks without R ("meta | ...") apart
const kinds = { r: 0, tie: 0, fault: 0, tool: 0, open: 0 }, withoutR = { ...kinds };
for (const [name, v] of Object.entries(json("config/ledger.json"))) (name.startsWith("meta |") ? withoutR : kinds)[v.status]++;
writeFileSync(new URL("../reliability/random.json", import.meta.url), `${JSON.stringify({
  about: "Counts of the random comparison with R over all runs and versions; written by scripts/reliability-random.mjs. unexplained: before they were judged.",
  read, version, runs: Object.keys(runs).length, total, kinds, withoutR, first: reached[batches[0].release].functions, batches,
  functions: Object.fromEntries(Object.entries(functions).sort(([a], [b]) => a.localeCompare(b))),
}, null, 1)}\n`);
console.log(read, total, kinds, withoutR);
