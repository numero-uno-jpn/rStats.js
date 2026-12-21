// glmnb142-edge1.ts: the first pass over the edge cases of 1.42.0 on the rStats.js side (no R): invariances of glmNb
// under the scale and the shift of a covariate, the scale of the weights, rows of weight 0 and an offset; the ends of
// the options. Log: experiments/glmnb142-log.md, section 4.
//   npx esbuild experiments/glmnb142-edge1.ts --bundle --platform=node --format=esm --outfile=$TMP/e1.mjs && node $TMP/e1.mjs
import { readFileSync } from "node:fs";
import { glm, glmSummary } from "../src/entries/tests.js";
import { glmNb, negativeBinomial, thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";

const fx = JSON.parse(readFileSync("test/fixtures/glmnb142.json", "utf8"));
const d = fx.data.d as Record<string, any[]>;
const sig = (v: unknown): unknown => (typeof v === "number" ? Number(v.toPrecision(12)) : Array.isArray(v) ? v.map(sig) : v);
function t(label: string, f: () => unknown): any {
  const t0 = Date.now();
  try {
    const r = f();
    console.log(label, JSON.stringify(sig(r), (_k, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v)), `${Date.now() - t0}ms`);
    return r;
  } catch (e) {
    console.log(label, "ERROR", (e as Error).message.slice(0, 160), `${Date.now() - t0}ms`);
    return undefined;
  }
}
const brief = (f: any) => ({ b: f.coefficients, th: f.theta, se: f.seTheta, ll: f.twoLogLik, it: f.iter, cv: f.converged, w: f.warnings });
const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
const F = "Days ~ Sex + Age + z";
const base = glmNb(F, d);
const sb = glmSummary(base);
console.log("base", JSON.stringify(sig(brief(base))), JSON.stringify(sig(sb.stdError)));
const zi = base.model.columnNames.indexOf("z");

console.log("\n== covariate scale (z * s): slope * s, theta, 2ll, se * s against the base (relative)");
for (const s of [1e-300, 1e-150, 1e-8, 1e8, 1e150, 1e300, 2 ** 1000, 2 ** -1000]) {
  t(`z*${s.toExponential(0)}`, () => {
    const f = glmNb(F, { ...d, z: d.z!.map((v) => v * s) });
    const se = glmSummary(f).stdError;
    return { slope: rel(f.coefficients[zi]! * s, base.coefficients[zi]!), b0: rel(f.coefficients[0]!, base.coefficients[0]!), th: rel(f.theta, base.theta), ll: rel(f.twoLogLik, base.twoLogLik), se: rel(se[zi]! * s, sb.stdError[zi]!), it: f.iter, w: f.warnings };
  });
}
console.log("\n== covariate shift (z + c)");
for (const c of [1e4, 1e8, 1e12, 1e15]) {
  t(`z+${c.toExponential(0)}`, () => {
    const f = glmNb(F, { ...d, z: d.z!.map((v) => v + c) });
    const se = glmSummary(f).stdError;
    return { slope: rel(f.coefficients[zi]!, base.coefficients[zi]!), th: rel(f.theta, base.theta), ll: rel(f.twoLogLik, base.twoLogLik), se: rel(se[zi]!, sb.stdError[zi]!), it: f.iter, rank: f.rank, w: f.warnings };
  });
}
console.log("\n== weights scale (w * s): coefficients and theta the same, 2ll * s, seTheta / sqrt(s)");
const bw = glmNb(F, d, { weights: "w" });
console.log("base w", JSON.stringify(sig(brief(bw))));
for (const s of [1e-300, 1e-200, 1e-100, 1e100, 1e200, 1e300]) {
  t(`w*${s.toExponential(0)}`, () => {
    const f = glmNb(F, { ...d, w: d.w!.map((v) => v * s) }, { weights: "w" });
    return { b: Math.max(...f.coefficients.map((v, j) => rel(v, bw.coefficients[j]!))), th: rel(f.theta, bw.theta), ll: rel(f.twoLogLik / s, bw.twoLogLik), se: rel(f.seTheta * Math.sqrt(s), bw.seTheta), aic: f.aic, dev: f.deviance, it: f.iter, w: f.warnings };
  });
}
console.log("\n== rows of weight 0 = the rows left out");
t("w0", () => {
  const w = d.w!.map((v, i) => (i % 5 === 0 ? 0 : v));
  const keep = w.flatMap((v, i) => (v > 0 ? [i] : []));
  const sub = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keep.map((i) => v[i])]));
  const f = glmNb(F, { ...d, w }, { weights: "w" });
  const g = glmNb(F, { ...sub, w: keep.map((i) => w[i]) }, { weights: "w" });
  return { b: Math.max(...f.coefficients.map((v, j) => rel(v, g.coefficients[j]!))), th: rel(f.theta, g.theta), ll: rel(f.twoLogLik, g.twoLogLik), se: rel(f.seTheta, g.seTheta), df: [f.dfResidual, g.dfResidual], aic: [f.aic, g.aic] };
});
t("w all 0", () => brief(glmNb(F, { ...d, w: d.w!.map(() => 0) }, { weights: "w" })));
t("w negative", () => brief(glmNb(F, { ...d, w: d.w!.map((v, i) => (i === 3 ? -1 : v)) }, { weights: "w" })));
t("w one positive", () => brief(glmNb("Days ~ 1", { ...d, w: d.w!.map((_, i) => (i === 3 ? 1 : 0)) }, { weights: "w" })));

console.log("\n== offset + c: intercept - c, the rest the same");
for (const c of [-700, -300, -30, 30, 300, 700, 1e4]) {
  t(`offset ${c}`, () => {
    const f = glmNb("Days ~ Sex + Age + z + offset(o)", { ...d, o: d.z!.map(() => c) });
    return { b0: rel(f.coefficients[0]! + c, base.coefficients[0]!), b: Math.max(...f.coefficients.slice(1).map((v, j) => rel(v, base.coefficients[j + 1]!))), th: rel(f.theta, base.theta), ll: rel(f.twoLogLik, base.twoLogLik), it: f.iter, w: f.warnings };
  });
}
console.log("\n== initTheta and maxit");
for (const th of [1e-300, 1e-12, 1e-4, 0.1, 1, 100, 1e8, 1e150, 1e300]) {
  t(`initTheta ${th}`, () => {
    const f = glmNb(F, d, { initTheta: th });
    return { b: Math.max(...f.coefficients.map((v, j) => rel(v, base.coefficients[j]!))), th: rel(f.theta, base.theta), ll: rel(f.twoLogLik, base.twoLogLik), it: f.iter, cv: f.converged, w: f.warnings };
  });
}
for (const bad of [0, -1, NaN, Infinity]) t(`initTheta ${bad}`, () => brief(glmNb(F, d, { initTheta: bad })));
for (const m of [1, 2, 3, 0, -1, NaN, 1.5, Infinity]) t(`maxit ${m}`, () => { const f = glmNb(F, d, { maxit: m }); return { th: rel(f.theta, base.theta), it: f.iter, cv: f.converged, w: f.warnings }; });

console.log("\n== y scale (not an invariance): counts * s");
for (const s of [1e3, 1e6, 1e9, 1e12, 1e15, 1e50, 1e150, 1e300]) t(`y*${s.toExponential(0)}`, () => brief(glmNb(F, { ...d, Days: d.Days!.map((v) => v * s) })));
console.log("\n== y positive only, scaled (theta should stay: no zeros)");
const dp = { ...d, Days: d.Days!.map((v) => v + 1) };
t("y+1", () => brief(glmNb(F, dp)));
for (const s of [1e6, 1e12, 1e100, 1e150, 1e200, 1e300]) t(`(y+1)*${s.toExponential(0)}`, () => brief(glmNb(F, { ...dp, Days: dp.Days!.map((v) => v * s) })));
console.log("\n== tiny y");
for (const s of [1e-3, 1e-8, 1e-100, 1e-300]) t(`y*${s.toExponential(0)}`, () => brief(glmNb(F, { ...d, Days: d.Days!.map((v) => v * s) })));

console.log("\n== theta of the family under glm at the ends");
for (const th of [1e-300, 1e-100, 1e-12, 1e-8, 1e-4, 1e4, 1e8, 1e12, 1e100, 1e300, Infinity]) {
  t(`glm theta ${th}`, () => {
    const f = glm(F, d, { family: negativeBinomial(th) });
    const s = glmSummary(f);
    return { b: f.coefficients, dev: f.deviance, nulldev: f.nullDeviance, aic: f.aic, disp: s.dispersion, se: s.stdError[1], it: f.iter, cv: f.converged, w: f.warnings };
  });
}
t("poisson", () => { const f = glm(F, d, { family: "poisson" }); const s = glmSummary(f); return { b: f.coefficients, dev: f.deviance, nulldev: f.nullDeviance, aic: f.aic, disp: s.dispersion, se: s.stdError[1] }; });
for (const bad of [0, -1, NaN]) t(`negativeBinomial(${bad})`, () => negativeBinomial(bad));
t("glm theta NaN", () => glm(F, d, { family: { family: "negative.binomial", theta: NaN } }).coefficients);

console.log("\n== theta estimators on the Poisson fit: scale of the weights, tiny and huge");
const pf = glm(F, d, { family: "poisson" });
const [y, mu] = [pf.y, pf.fittedValues];
t("ml", () => thetaMl(y, mu));
t("md", () => thetaMd(y, mu, pf.dfResidual));
t("mm", () => thetaMm(y, mu, pf.dfResidual));
for (const s of [1e-300, 1e-200, 1e200, 1e300]) {
  const w = y.map(() => s);
  t(`ml w=${s}`, () => thetaMl(y, mu, { weights: w }));
  t(`md w=${s} dfr*s`, () => thetaMd(y, mu, pf.dfResidual * s, { weights: w }));
  t(`mm w=${s} dfr*s`, () => thetaMm(y, mu, pf.dfResidual * s, { weights: w }));
}
