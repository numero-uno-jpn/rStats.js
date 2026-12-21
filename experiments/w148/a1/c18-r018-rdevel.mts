// A1 item 7 (R018): wilcox.test's exact conditional interval with ties on R-devel r91121 (12-r018-rdevel.txt, after the
// fix of PR#19404) against rStats.js's wilcoxTest and R 4.6.2 (experiments/r018-144/probe-out.json): the interval and
// the reported conf.level
import { readFileSync } from "node:fs";
import { wilcoxTest } from "../../../src/index.js";
const dev = JSON.parse(readFileSync("experiments/w148/a1/12-r018-rdevel.txt", "utf8")).out;
const old = JSON.parse(readFileSync("experiments/r018-144/probe-out.json", "utf8")).out;
const cases = JSON.parse(readFileSync("experiments/r018-144/cases.json", "utf8"));
const num = (v: unknown): number => (v === "-Inf" ? -Infinity : v === "Inf" ? Infinity : Number(v));
let same = 0, diffDev = 0;
dev.forEach((r: any, k: number) => {
  const o = old[k];
  const opts = { confInt: true, exact: true, alternative: r.alt, confLevel: r.level } as any;
  const t: any = r.kind === "two" ? wilcoxTest(cases.two[r.i - 1][0], cases.two[r.i - 1][1], opts) : wilcoxTest(cases.one[r.i - 1], opts);
  const ci = [t.confInt[0], t.confInt[1]].map(Number); const lev = t.confInt.confLevel ?? t.confLevel;
  const rci = r.ci.map(num);
  const agree = ci.length === 2 && ci.every((v: number, i: number) => v === rci[i]) && Math.abs(Number(lev) - num(r.achieved)) < 1e-12;
  const changed = JSON.stringify(o.ci) !== JSON.stringify(r.ci.map((v: unknown) => (typeof v === "string" ? v : Number(v)))) || Math.abs(num(o.achieved) - num(r.achieved)) > 1e-12;
  if (agree) same++; else diffDev++;
  if (!agree || changed) console.log(`${r.kind}${r.i} ${r.alt} ${r.level}: devel [${rci}] ${num(r.achieved).toFixed(6)} | 4.6.2 [${o.ci}] ${Number(o.achieved).toFixed(6)} | rStats.js [${ci}] ${Number(lev).toFixed(6)}${agree ? "" : "  <-"}`);
});
console.log(`${same} agree with R-devel, ${diffDev} differ`);
