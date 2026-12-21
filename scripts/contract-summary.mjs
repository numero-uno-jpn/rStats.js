// The findings of the contract audit (test/helpers/contract.ts, FUZZ_CONTRACT) in a few lines, for the triage:
//
//   node scripts/contract-summary.mjs <findings.jsonl ...> [--property <name>] [--fn <regex>] [--examples <k>] [--width <w>]
//
// prints the count of findings per property, then per property each function with its count, the number of cases
// and one example (the shortest) cut to the width (default 160). --property and --fn narrow the list; --examples k
// prints up to k examples per function.
import { existsSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const files = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const property = opt("--property");
const fnRe = opt("--fn") ? new RegExp(opt("--fn")) : undefined;
const k = Number(opt("--examples", 1));
const width = Number(opt("--width", 160));

const rows = files.filter(existsSync).flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
const groups = new Map();
for (const r of rows) {
  if (property && r.property !== property) continue;
  if (fnRe && !fnRe.test(r.fn)) continue;
  const p = groups.get(r.property) ?? new Map();
  groups.set(r.property, p);
  const g = p.get(r.fn) ?? { count: 0, cases: new Set(), experiments: new Set(), examples: [] };
  p.set(r.fn, g);
  g.count++;
  g.cases.add(`${r.experiment}#${r.index}`);
  g.experiments.add(r.experiment);
  g.examples.push(r);
}
const cut = (s) => (s.length > width ? `${s.slice(0, width - 1)}…` : s);
console.log(`${rows.length} findings in ${files.length} file(s)`);
for (const [p, fns] of [...groups].sort()) {
  const total = [...fns.values()].reduce((s, g) => s + g.count, 0);
  console.log(`\n== ${p}: ${total} findings, ${fns.size} functions`);
  for (const [fn, g] of [...fns].sort((a, b) => b[1].count - a[1].count)) {
    console.log(`  ${fn} (${g.count}, ${g.cases.size} cases; ${[...g.experiments].join(" ")})`);
    const ex = g.examples.sort((a, b) => JSON.stringify(a).length - JSON.stringify(b).length).slice(0, k);
    for (const e of ex) console.log(`    #${e.index} ${cut(`${JSON.stringify(e.opts)} ${JSON.stringify(e.detail)}`)}`);
  }
}
