// B10a item 3: wilcoxTest's exact conditional interval against R-devel r91121's 126 cases (a1/12-r018-rdevel.txt)
import { readFileSync } from "node:fs";
import { wilcoxTest } from "../../../src/index.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/12-r018-rdevel.txt", "utf8")).out as any[];
const cases = JSON.parse(readFileSync("experiments/r018-144/cases.json", "utf8"));
const num = (v: any) => (v === "-Inf" ? -Infinity : v === "Inf" ? Infinity : Number(v));
let bad = 0;
for (const r of R) {
  const o = { confInt: true, exact: true, alternative: r.alt, confLevel: r.level } as any;
  const js: any = r.kind === "two" ? wilcoxTest(cases.two[r.i - 1][0], cases.two[r.i - 1][1], o) : wilcoxTest(cases.one[r.i - 1], o);
  const ci = js.confInt, lv = js.confLevel ?? js.confInt.confLevel;
  const ok = ci[0] === num(r.ci[0]) && ci[1] === num(r.ci[1]) && Math.abs(lv - num(r.achieved)) < 1e-9;
  if (!ok) { bad++; console.log("DIFF", r.kind, r.i, r.alt, r.level, JSON.stringify(r.ci), r.achieved, "js", ci, lv); }
}
console.log("mismatches", bad, "of", R.length);
