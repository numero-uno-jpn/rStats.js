// 1.42.2 survey, probe 2, rStats.js's side of experiments/na1422-probe2.R (same labels; NA is NaN, or null in a data
// frame or group). Bundled with esbuild and run under Node 24:
//   npx esbuild experiments/na1422-probe2.ts --bundle --platform=node --format=esm --outfile=/tmp/na1422-probe2.mjs
//   node /tmp/na1422-probe2.mjs > experiments/na1422-probe2-js.txt
import * as R from "../src/api-reference.js";

const warnings: string[] = [];
R.setWarningHandler((w: unknown) => void warnings.push(String((w as { message?: string }).message ?? w).slice(0, 60)));
const SHOW = ["statistic", "parameter", "pValue", "estimate", "coefficients", "coef", "df", "y", "fit", "counts", "n", "order"];
const round = (_k: string, v: unknown) => (typeof v === "number" ? (Number.isFinite(v) ? Number(v.toPrecision(7)) : String(v)) : v);
function show(v: unknown): string {
  if (v !== null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Float64Array)) {
    const o = v as Record<string, unknown>;
    const picked = Object.fromEntries(SHOW.filter((k) => k in o).map((k) => [k, o[k]]));
    if (Object.keys(picked).length > 0) v = picked;
  }
  if (v instanceof Float64Array) v = [...v];
  return (JSON.stringify(v, round) ?? String(v)).slice(0, 200);
}
function pr(label: string, f: () => unknown): void {
  warnings.length = 0;
  let s: string;
  try {
    s = show(f());
  } catch (e) {
    s = `ERROR: ${(e as Error).message.slice(0, 120)}`;
  }
  if (warnings.length) s += `  [warn: ${warnings.join(" | ")}]`;
  console.log(`${label} : ${s}`);
}
const rep = (v: number, n: number) => Array.from({ length: n }, () => v);
const replace = <T>(a: readonly T[], idx: number[], v: T | T[]) => a.map((e, i) => (idx.includes(i + 1) ? (Array.isArray(v) ? v[idx.indexOf(i + 1)]! : v) : e));
const A = R as Record<string, (...a: unknown[]) => any>;
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1];
const y = [2.1, 3.9, 6.2, 8.1, 9.8, 12.5, 13.9, 16.4];
const g = ["a", "a", "b", "b", "c", "c", "a", "b"];
const k = [2, 4, 6, 8, 10, 12, 14, 16];
const N = null as unknown as string;
const gNA = replace(g, [2], N);
const d = { x, y, g, k };

pr("g1 kruskal formula g NA", () => A.kruskalTest("x ~ g", { ...d, g: gNA }));
pr("g1b kruskal vector g NaN", () => A.kruskalTest(x, [1, NaN, 2, 2, 3, 3, 1, 2]));
pr("g2 aov vector g NA", () => A.aov(x, gNA));
pr("g3 pairwise.t.test g NA", () => A.pairwiseTTest(x, gNA));
pr("g4 t.test formula g NA", () => A.tTest("x ~ g", { ...d, g: replace(g.map((v) => (v === "a" ? "a" : "b")), [2], N) }));
pr("g5 chisq x,y factors NA", () => A.chisqTest(["u", "v", "u", "v", null, "u", "v", "u"], ["p", "p", "q", "q", "p", "q", null, "p"], { correct: false }));
pr("g6 xtabs g NA", () => A.xtabs("~ g", { ...d, g: gNA }));
pr("g7 xtabs g NA addNA", () => A.xtabs("~ g", { ...d, g: gNA }, { addNA: true }));
pr("g8 lm factor all one level after NA", () => A.lm("y ~ g", { ...d, g: ["a", N, N, N, N, N, "a", N] }));
pr("g9 empty string level", () => A.lm("y ~ g", { ...d, g: replace(g, [1], "") }));
pr("w1 glm weights NA", () => A.glm("k ~ x", d, { family: "poisson", weights: replace(rep(1, 8), [4], NaN) }));
pr("w2 glm offset NA", () => A.glm("k ~ x", d, { family: "poisson", offset: replace(rep(0, 8), [3], NaN) }));
pr("w3 glm x NA", () => A.glm("k ~ x", { ...d, x: replace(x, [3], NaN) }, { family: "poisson" }));
pr("w4 weighted lm all weights NA", () => A.lm("y ~ x", d, { weights: rep(NaN, 8) }));
const f = A.glm("k ~ x", d, { family: "poisson" });
pr("nd1 glm predict newdata NA", () => A.glmPredict(f, { newdata: { x: [2, NaN] }, type: "response" }));
const dl = { y: [...y, ...y.map((v) => v + 1), ...y.map((v) => v - 1)], x: [...x, ...x, ...x], s: Array.from({ length: 24 }, (_, i) => "pqrs"[i % 4]!) };
const fl = A.lmer("y ~ x + (1 | s)", dl);
pr("nd2 lmer predict x NA", () => A.lmerPredict(fl, { newdata: { x: [2, NaN], s: ["p", "q"] } }));
pr("nd3 lmer predict s NA", () => A.lmerPredict(fl, { newdata: { x: [2, 3], s: ["p", N] } }));
const ds = { t: [5, 8, 3, 9, 12, 4, 7, 10], st: [1, 0, 1, 1, 0, 1, 1, 0], x, z: [1, 1, 2, 2, 1, 2, 1, 2] };
pr("s1 coxph time NA", () => A.coxph("Surv(t, st) ~ x", { ...ds, t: replace(ds.t, [2], NaN) }));
pr("s2 coxph status NA", () => A.coxph("Surv(t, st) ~ x", { ...ds, st: replace(ds.st, [3], NaN) }));
pr("s3 coxph strata NA", () => A.coxph("Surv(t, st) ~ x + strata(z)", { ...ds, z: replace(ds.z, [4], NaN) }));
pr("s4 survfit time NA n", () => A.survfit("Surv(t, st) ~ 1", { ...ds, t: replace(ds.t, [2], NaN) }).n);
const dg = { y: [...k, ...k.map((v) => v + 2)], x: [...x, ...x], id: Array.from({ length: 16 }, (_, i) => Math.floor(i / 4) + 1) };
pr("c1 geeglm id NA", () => A.geeglm("y ~ x", dg, { id: replace(dg.id, [5], NaN), family: "poisson" }));
pr("c2 geeglm y NA", () => A.geeglm("y ~ x", { ...dg, y: replace(dg.y, [5], NaN) }, { id: dg.id, family: "poisson" }));
pr("r1 rma yi NA", () => { const r = A.rma([0.1, 0.3, NaN, 0.5, 0.2], [0.02, 0.03, 0.01, 0.04, 0.02]); return [r.b ?? r.beta, r.tau2, r.k]; });
pr("r2 rma vi NA", () => { const r = A.rma([0.1, 0.3, 0.4, 0.5, 0.2], [0.02, NaN, 0.01, 0.04, 0.02]); return [r.b ?? r.beta, r.k]; });
const z = [1.2, 0.8, 1.9, 2.4, 1.7, 2.9, 3.1, 2.6, 3.8, 4.1, 3.5, 4.6, 5.0, 4.4, 5.6, 5.9];
pr("ts1 arima NA", () => { const r = A.arima(replace(z, [6], NaN), { order: [1, 0, 0] }); return [r.coef, r.loglik]; });
pr("ts2 arima many NA", () => A.arima(replace(z, [3, 6, 9, 12], NaN), { order: [1, 0, 0] }).coef);
pr("ts3 ar NA", () => A.ar(replace(z, [6], NaN)).order);
pr("ts4 Box.test NA", () => A.boxTest(replace(z, [6], NaN)));
pr("ts5 diff NA", () => [...A.diff(replace(z, [6], NaN))].slice(3, 7));
const cols = [replace(x, [1], NaN), replace(y, [2], NaN), k];
pr("ts6 cor pairwise", () => A.cor(x.map((_, i) => cols.map((c) => c[i]!)), undefined, { use: "pairwise.complete.obs" }));
