// The times of the common models and tests on larger data (big-data.mjs): node big.mjs <dir>; the same in R: big.R; the ratios: big-compare.mjs
import { readFileSync, writeFileSync } from "node:fs";
import * as descriptive from "../../src/entries/descriptive.js";
import * as mixed from "../../src/entries/mixed.js";
import * as multivariate from "../../src/entries/multivariate.js";
import * as regression from "../../src/entries/regression.js";
import * as smoothing from "../../src/entries/smoothing.js";
import * as tests from "../../src/entries/tests.js";
import * as timeseries from "../../src/entries/timeseries.js";
import * as causal from "../../src/entries/causal.js";
import * as emmeans from "../../src/entries/emmeans.js";
import * as core from "../../src/index.js";
const L = Object.assign({}, core, descriptive, mixed, multivariate, regression, smoothing, tests, timeseries, causal, emmeans) as any, dir = process.argv[2]!;
L.setWarningHandler?.(() => {});
const read = (name: string): Record<string, any[]> => { const [head, ...rows] = readFileSync(`${dir}/${name}.csv`, "utf8").trim().split("\n").map((l) => l.split(",")); return Object.fromEntries(head!.map((k, j) => [k, rows.map((r) => (/^[a-z]/.test(r[j]!) ? r[j]! : Number(r[j])))])); };
const d = read("d"), v = read("ts").v!, m = read("m"), e = read("meta"), M = Object.values(m)[0]!.map((_, i) => Object.values(m).map((c) => c[i])), F = "y ~ x1 + x2 + x3", S = "Surv(time, status) ~ x1 + x2 + x3";
const o = { ...d, ord: d.ord!.map((k) => `L${k}`) };
const half = Object.fromEntries(Object.entries(d).map(([k, c]) => [k, c.slice(0, 500)])), X = d.x1!.map((a, i) => [a, d.x2![i]]), Mh = M.slice(0, 200), bin = (f: string): string => f.replace("y ~", "bin ~");
const one = (k: string): number[] => half[k] as number[], by = (k: string, t: number): number[] => d[k]!.filter((_, i) => d.bin![i] === t);
const C: Record<string, () => unknown> = {
  lm: () => L.lm(F, d), glm_binomial: () => L.glm(bin(F), d, { family: "binomial" }), glm_poisson: () => L.glm("cnt ~ x1 + x2 + x3", d, { family: "poisson" }), glmNb: () => L.glmNb("cnt ~ x1 + x2 + x3", d), polr: () => L.polr("ord ~ x1 + x2 + x3", o), clm: () => L.clm("ord ~ x1 + x2 + x3", o),
  lmer: () => L.lmer(`${F} + (1 | g)`, d), lmer_slope: () => L.lmer(`${F} + (x1 | g) + (1 | h)`, d), glmer: () => L.glmer(`${bin(F)} + (1 | g)`, d, { family: "binomial" }), glmer_slope: () => L.glmer(`${bin(F)} + (x1 | g) + (1 | h)`, d, { family: "binomial" }), clmm: () => L.clmm("ord ~ x1 + x2 + x3 + (1 | g)", o), coxme: () => L.coxme(`${S} + (1 | g)`, d),
  coxph: () => L.coxph(S, d), survfit: () => L.survfit("Surv(time, status) ~ x3", d), survreg: () => L.survreg(S, d, { dist: "weibull" }), rq: () => L.rq(F, d), rlm: () => L.rlm(F, d), geeglm: () => L.geeglm(F, { ...d }, { id: d.g, corstr: "exchangeable" }),
  loess: () => L.loess("y ~ x1", d), lowess: () => L.lowess(d.x1, d.y), smoothSpline: () => L.smoothSpline(d.x1, d.y), density: () => L.density(d.y),
  ets: () => L.ets(v, { model: "AAA", frequency: 12 }), ets_zzz: () => L.ets(v, { frequency: 12 }), arima: () => L.arima(v, { order: [1, 1, 1], seasonal: { order: [0, 1, 1], period: 12 } }), arima_sar: () => L.arima(v, { order: [1, 1, 1], seasonal: { order: [1, 1, 1], period: 12 } }), autoArima: () => L.autoArima(v, { frequency: 12 }), structTS: () => L.structTS(v, { frequency: 12, type: "BSM" }), stl: () => L.stl(v, { frequency: 12, sWindow: "periodic" }), holtWinters: () => L.holtWinters(v, { frequency: 12 }),
  rma: () => L.rma(e.yi, e.vi), rmaMv: () => L.rmaMv(e.yi, e.vi, { random: "~ 1 | study/es", data: e }), roc: () => L.roc(d.bin, d.y), factanal: () => L.factanal(M, 3), prcomp: () => L.prcomp(M), dist_hclust: () => L.hclust(L.dist(M)), glmnet: () => L.glmnet(M.map((r) => r.slice(1)), M.map((r) => r[0])), omega: () => L.omega(M, { nfactors: 3 }), lda: () => L.lda(M, M.map((_, i) => i % 3)), isoMDS: () => L.isoMDS(L.dist(Mh)), cmdscale: () => L.cmdscale(L.dist(M)), silhouette: () => L.silhouette(M.map((_, i) => 1 + (i % 3)), L.dist(M)),
  wilcoxTest: () => L.wilcoxTest(by("y", 0), by("y", 1), { confInt: true }), wilcoxTest_exact: () => L.wilcoxTest(one("x1").slice(0, 100), one("x2").slice(0, 100), { exact: true }), kruskalTest: () => L.kruskalTest(d.y, d.grp), corTest_kendall: () => L.corTest(d.x1, d.y, { method: "kendall" }), fisherTest: () => L.fisherTest([[12, 9, 14], [7, 15, 11], [10, 8, 13]]), chisqTest: () => L.chisqTest([[120, 90, 140], [70, 150, 110]]), adTest: () => L.adTest(d.y), shapiroTest: () => L.shapiroTest(d.y), leveneTest: () => L.leveneTest(d.y, d.grp),
  tukeyHSD: () => L.tukeyTest?.(d.y, d.grp) ?? L.TukeyHSD(L.aov("y ~ grp", { ...d, grp: d.grp!.map(String) })), emmeans: () => L.emmeans(L.lm(F, d), "pairwise ~ x3"), gamesHowell: () => L.gamesHowellTest(d.y, d.grp), dunnett: () => L.dunnettTest(d.y, d.grp), polychor: () => L.polychor(d.ord, d.grp),
};
const rows: { id: string; ms?: number; error?: string }[] = [];
const only = process.argv.slice(3); // (some of them alone)
for (const [id, f] of Object.entries(C)) {
  if (only.length > 0 && !only.includes(id)) continue;
  try { const t0 = performance.now(); f(); const first = performance.now() - t0; let best = first; for (let i = 0; i < (first > 1500 ? 1 : first > 200 ? 3 : 12); i++) { const t = performance.now(); f(); best = Math.min(best, performance.now() - t); } rows.push({ id, ms: best }); } catch (x) { rows.push({ id, error: String(x).slice(0, 170) }); }
}
if (only.length === 0) writeFileSync(`${dir}/js.json`, JSON.stringify(rows)); else for (const r of rows) console.log(r.id, r.ms?.toFixed(1)); for (const r of rows.filter((q) => q.error)) console.log(r.id, r.error);
