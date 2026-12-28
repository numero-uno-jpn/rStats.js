// Functions of long data (n 20,000) and larger exact tests: node large.mjs <dir> <id>: ms, one run after one to compile. All: large-run.sh; in R: large.R
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as core from "../../src/index.js";
import * as descriptive from "../../src/entries/descriptive.js";
import * as multivariate from "../../src/entries/multivariate.js";
import * as regression from "../../src/entries/regression.js";
import * as smoothing from "../../src/entries/smoothing.js";
import * as tests from "../../src/entries/tests.js";
import * as timeseries from "../../src/entries/timeseries.js";
const L = Object.assign({}, core, descriptive, multivariate, regression, smoothing, tests, timeseries) as any, [, , dir, id] = process.argv as string[];
L.setWarningHandler(() => {});
if (!existsSync(`${dir}/d.csv`)) {
  let s = 987654; const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  writeFileSync(`${dir}/d.csv`, ["x,w,y,b,k,g,time,status", ...Array.from({ length: 20000 }, (_, i) => { const x = z(), w = z(); return [x.toFixed(6), w.toFixed(6), (x + 0.5 * w + z()).toFixed(6), u() < 1 / (1 + Math.exp(-x)) ? 1 : 0, Math.floor(-Math.log(u()) * Math.exp(0.5 * x) * 2), i % 5, (-Math.log(u()) * Math.exp(-x)).toFixed(4), u() < 0.7 ? 1 : 0].join(); })].join("\n") + "\n");
}
const [head, ...rows] = readFileSync(`${dir}/d.csv`, "utf8").trim().split("\n").map((l) => l.split(","));
const d = Object.fromEntries(head!.map((k, j) => [k, rows.map((r) => Number(r[j]))])) as Record<string, number[]>, { x, w, y, b, k, g } = d as any, few = (v: number[], n: number): number[] => v.slice(0, n);
const F = "y ~ x + w", d5 = Object.fromEntries(Object.entries(d).map(([q, v]) => [q, few(v, 5000)]));
const positive = Object.fromEntries(Object.entries(d).map(([q, v]) => [q, v.filter((_, i) => d.time![i]! > 0)]));
export const calls: Record<string, () => unknown> = {
  lm: () => L.lm(F, d), glm: () => L.glm("b ~ x + w", d, { family: "binomial" }), glmNb: () => L.glmNb("k ~ x + w", d), rlm: () => L.rlm(F, d), rq: () => L.rq(F, d), loess5: () => L.loess(few(x, 5000), few(y, 5000)), lowess: () => L.lowess(x, y), smoothSpline: () => L.smoothSpline(x, y), density: () => L.density(y),
  coxph: () => L.coxph("Surv(time, status) ~ x + w", d), survfit: () => L.survfit("Surv(time, status) ~ g", d), survdiff: () => L.survdiff(d.time, d.status, g), survreg: () => L.survreg("Surv(time, status) ~ x + w", positive),
  tTest: () => L.tTest(x, y), wilcox: () => L.wilcoxTest(x, y), wilcoxCi5: () => L.wilcoxTest(few(x, 5000), few(y, 5000), { confInt: true }), signedCi5: () => L.wilcoxTest(few(x, 5000), few(y, 5000), { confInt: true, paired: true }), kruskal: () => L.kruskalTest(y, g), kendall: () => L.corTest(x, y, { method: "kendall" }), spearman: () => L.corTest(x, y, { method: "spearman" }), ks: () => L.ksTest(x, y), ansari: () => L.ansariTest(few(x, 5000), few(y, 5000)), mood: () => L.moodTest(x, y), adTest: () => L.adTest(y), lillie: () => L.lillieTest(y), levene: () => L.leveneTest(y, g), fligner: () => L.flignerTest(y, g), friedman: () => L.friedmanTest(Array.from({ length: 5000 }, (_, i) => [x[i], y[i], w[i]])),
  roc: () => L.roc(b, y), rocCi5: () => L.ciAuc(L.roc(few(b, 5000), few(y, 5000))), acf: () => L.acf(y), ar: () => L.ar(y), spectrum: () => L.specPgram(y), stl: () => L.stl(y, { frequency: 12, sWindow: "periodic" }), holtWinters: () => L.holtWinters(y, { beta: false, gamma: false }), arma11: () => L.arima(few(y, 5000), { order: [1, 0, 1] }), adf: () => L.adfTest(y), kmeans: () => L.kmeans(x.map((v: number, i: number) => [v, y[i]]), 3), hclust2: () => L.hclust(L.dist(Array.from({ length: 2000 }, (_, i) => [x[i], y[i]]))), prcomp: () => L.prcomp(x.map((v: number, i: number) => [v, y[i], w[i]])), quantile: () => L.quantile(x, [0.1, 0.5, 0.9]), mad: () => L.mad(x), huber: () => L.huber?.(x),
  isoreg: () => L.isoreg(x, y), ppr2: () => L.supsmu(x, y), gam: () => L.smoothSpline(x, y, { df: 10 }), ecdf: () => L.ecdf(x), table: () => L.table(k), aggregate: () => L.aovTest?.(y, g), oneway: () => L.onewayTest(y, g), bartlett: () => L.bartlettTest("y ~ g", { y, g: g.map(String) }), dunn: () => L.dunnTest(y, g), hlm5: () => L.lmrob?.(F, d5), geeglm5: () => L.geeglm(F, d5, { id: Array.from({ length: 5000 }, (_, i) => Math.floor(i / 5)), corstr: "ar1" }), vcovHC: () => L.vcovHC(L.lm(F, d)), cooks: () => L.lmInfluenceMeasures(L.lm(F, d5)), hosmer: () => L.hoslemTest?.(b, b.map(() => 0.5)),
  fisher3: () => L.fisherTest([[12, 9, 14], [7, 15, 11], [10, 8, 13]]), fisher4: () => L.fisherTest([[5, 6, 4, 5], [3, 7, 6, 4], [6, 2, 5, 7], [4, 5, 6, 5]]), fisher2k: () => L.fisherTest([[12, 9, 14, 8, 11, 6], [7, 15, 11, 9, 10, 12]]), fisher22: () => L.fisherTest([[1200, 900], [700, 1500]]), mantel: () => L.mantelhaenTest([[[12, 9], [7, 15]], [[14, 8], [11, 6]], [[10, 12], [9, 13]]], { exact: true }), signedExact: () => L.wilcoxTest(few(x, 500), few(y, 500), { paired: true, exact: true }), wilcoxExact: () => L.wilcoxTest(few(x, 300), few(y, 300), { exact: true }), mcnemar: () => L.mcnemarTest([[120, 90], [70, 150]]),
};
if (id === "--list") console.log(Object.keys(calls).join("\n"));
else if (id) try { calls[id]!(); const t = performance.now(), out = calls[id]!(); console.log(`${id},${out === undefined ? "missing" : (performance.now() - t).toFixed(1)}`); } catch (e) { console.log(`${id},error ${(e as Error).message.slice(0, 80).replaceAll(",", ";")}`); }
