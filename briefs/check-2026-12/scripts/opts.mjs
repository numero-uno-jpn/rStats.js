import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
function walk(d, re) { let r = []; for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) r = r.concat(walk(p, re)); else if (re.test(f)) r.push(p); } return r; }
const opts = {}; // fn -> Set(keys)
for (const f of walk(path.join(ROOT, "src"), /\.ts$/)) {
  const s = readFileSync(f, "utf8");
  const lists = {}; for (const m of s.matchAll(/const (\w+_KEYS\w*) = \[([^\]]*)\] as const;/g)) lists[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  for (const m of s.matchAll(/checkOptions\([^,]+, (\w+_KEYS\w*), "(\w+)"/g)) { (opts[m[2]] ??= new Set()); for (const k of lists[m[1]] ?? []) opts[m[2]].add(k); }
}
// all R-reference text: fixtures + experiments json arg keys (camelized), plus ref test statements
const camel = (n) => n.replace(/[._]([a-z])/g, (_, c) => c.toUpperCase());
const fxKeys = new Set();
for (const f of [...walk(path.join(ROOT, "test/fixtures"), /\.json$/), ...walk(path.join(ROOT, "experiments"), /\.json$/)]) {
  const s = readFileSync(f, "utf8"); for (const m of s.matchAll(/"([A-Za-z][\w.]*)"\s*:/g)) { fxKeys.add(m[1]); fxKeys.add(camel(m[1])); }
}
const table = JSON.parse(readFileSync("table2.json", "utf8"));
// text of ref files for each function
const out = [];
for (const t of table) {
  const keys = [...(opts[t.name] ?? [])]; if (!keys.length) continue;
  const texts = t.refFiles.map((r) => readFileSync(path.join(ROOT, r), "utf8")).join("\n");
  const missing = keys.filter((k) => !new RegExp(`\\b${k}\\b`).test(texts) && !fxKeys.has(k));
  const notInRefTests = keys.filter((k) => !new RegExp(`\\b${k}\\b`).test(texts));
  out.push({ entry: t.entry, name: t.name, nkeys: keys.length, missing, notInRefTests });
}
writeFileSync("opts.json", JSON.stringify(out, null, 1));
const withMissing = out.filter((o) => o.missing.length);
console.log("functions with options", out.length, "keys", out.reduce((a, o) => a + o.nkeys, 0), "fns with keys never in ref tests nor fixture keys", withMissing.length, "keys", withMissing.reduce((a, o) => a + o.missing.length, 0));
console.log("fns with keys not named in ref test files", out.filter(o=>o.notInRefTests.length).length, out.reduce((a,o)=>a+o.notInRefTests.length,0));
for (const o of withMissing) console.log(o.entry, o.name, o.missing.join(","));
