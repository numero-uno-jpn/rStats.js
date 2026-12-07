// Compares every fuzz1351 fixture (test/fixtures/fuzz1351/<area>.json and <area>-large.json.gz) with the output of
// its experiment (experiments/<name>.json), case by case: run before committing fixtures, from the root of the tree
// whose experiments built them (briefs/check-1.35.1.ja.md section 6). Prints "same" or the number of differing cases;
// a few cases differ for R's own reasons (uninitialised memory, the C stack's numbers in an error, subnormal ends:
// the integration notes of 1.35.1), which the tests' known differences cover.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const dir = "test/fixtures/fuzz1351/";
const rd = (p) => JSON.parse(p.endsWith(".gz") ? gunzipSync(readFileSync(p)).toString() : readFileSync(p, "utf8"));
const areas = readdirSync(dir).filter((f) => /^[a-z]+\.json$/.test(f)).map((f) => f.slice(0, -5));
for (const a of areas) {
  const ex = rd(dir + a + ".json").experiments;
  const lp = dir + a + "-large.json.gz";
  const large = existsSync(lp) ? rd(lp).experiments : {};
  for (const [name, e] of Object.entries(ex)) {
    let cases = e.cases;
    if (large[name]) { const p = large[name]; const all = new Array(cases.length + p.cases.length); p.at.forEach((q, j) => (all[q] = p.cases[j])); let k = 0; for (let i = 0; i < all.length; i++) if (all[i] === undefined) all[i] = cases[k++]; cases = all; }
    const out = JSON.parse(readFileSync(`experiments/${name}.json`, "utf8")).cases;
    let diff = 0, first = -1;
    if (out.length !== cases.length) { console.log(name, "LENGTH", out.length, cases.length); continue; }
    for (let i = 0; i < out.length; i++) if (JSON.stringify(out[i]) !== JSON.stringify(cases[i])) { diff++; if (first < 0) first = i; }
    console.log(diff ? "DIFF" : "same", name, cases.length, diff ? `${diff} first #${first}` : "");
  }
}
