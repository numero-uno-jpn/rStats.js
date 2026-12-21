// glmnb142-edge2.ts: the edge cases of 1.42.0 on the rStats.js side, second script: degenerate data (a perfect fit,
// levels of zeros only, few rows, constant responses), extreme overdispersion, links whose means leave the range,
// non-integer and missing responses, the matrix form, many rows and many levels, and the functions on a fit at the
// Poisson limit (theta = Infinity). Log: experiments/glmnb142-log.md, section 4.
import { readFileSync } from "node:fs";
import { add1, coeftest, drop1, extractAIC, glm, glmAnova, glmConfint, glmCooksDistance, glmPredict, glmResiduals, glmRstudent, glmSummary, step, vcovHC } from "../src/entries/tests.js";
import { glmNb, glmNbAnova, negativeBinomial, thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { format } from "../src/entries/format.js";

const fx = JSON.parse(readFileSync("test/fixtures/glmnb142.json", "utf8"));
const d = fx.data.d as Record<string, any[]>;
const sig = (v: unknown): unknown => (typeof v === "number" ? Number(v.toPrecision(10)) : Array.isArray(v) ? v.map(sig) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sig(x)])) : v);
function t(label: string, f: () => unknown): any {
  const t0 = Date.now();
  try {
    const r = f();
    console.log(label, JSON.stringify(sig(r), (_k, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v)), `${Date.now() - t0}ms`);
    return r;
  } catch (e) {
    console.log(label, "ERROR", (e as Error).message.slice(0, 200), `${Date.now() - t0}ms`);
    return undefined;
  }
}
const brief = (f: any) => ({ b: f.coefficients, th: f.theta, se: f.seTheta, ll: f.twoLogLik, dev: f.deviance, df: f.dfResidual, it: f.iter, cv: f.converged, w: f.warnings });
// a deterministic generator
let seed = 12345;
const unif = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) + 0.5) / 2147483648;
const rpois = (m: number) => { let k = 0, p = Math.exp(-m), s = p; const u = unif(); while (u > s && k < 1e4) { k++; p *= m / k; s += p; } return k; };
const rgamma = (a: number) => { // Marsaglia-Tsang with a boost for a < 1
  if (a < 1) return rgamma(a + 1) * unif() ** (1 / a);
  const dd = a - 1 / 3, c = 1 / Math.sqrt(9 * dd);
  for (;;) { let x = 0; for (let i = 0; i < 12; i++) x += unif(); x -= 6; const v = (1 + c * x) ** 3; if (v > 0 && Math.log(unif()) < 0.5 * x * x + dd - dd * v + dd * Math.log(v)) return dd * v; }
};
const rnb = (m: number, th: number) => rpois(Math.min((m * rgamma(th)) / th, 700));

console.log("== degenerate data");
t("saturated (one row per level)", () => brief(glmNb("y ~ f", { y: [3, 0, 7, 12, 1], f: ["a", "b", "c", "d", "e"] })));
t("n = 1", () => brief(glmNb("y ~ 1", { y: [4] })));
t("n = 2", () => brief(glmNb("y ~ 1", { y: [4, 40] })));
t("n = 2, slope", () => brief(glmNb("y ~ x", { y: [4, 40], x: [1, 2] })));
t("n = 3", () => brief(glmNb("y ~ x", { y: [4, 40, 3], x: [1, 2, 3] })));
t("constant y", () => brief(glmNb("y ~ x", { y: [5, 5, 5, 5, 5, 5], x: [1, 2, 3, 4, 5, 6] })));
t("all zero", () => brief(glmNb("y ~ x", { y: [0, 0, 0, 0], x: [1, 2, 3, 4] })));
t("one nonzero", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 3] })));
t("one nonzero = 1", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 1] })));
t("0/1 response", () => brief(glmNb("y ~ x", { y: [0, 1, 0, 1, 1, 0, 1, 1, 0, 1], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })));
t("a level of zeros only", () => brief(glmNb("y ~ f", { y: [0, 0, 0, 0, 3, 9, 1, 30, 2, 14, 0, 55], f: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] })));
t("quasi-separated x", () => brief(glmNb("y ~ x", { y: [0, 0, 0, 0, 0, 3, 9, 1, 30, 2, 14, 55], x: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1] })));
t("negative y", () => brief(glmNb("y ~ 1", { y: [1, -2, 3] })));
t("NaN y (formula)", () => brief(glmNb("y ~ x", { y: [1, NaN, 3, 0, 12, 4, 9], x: [1, 2, 3, 4, 5, 6, 7] })));
t("null y (formula)", () => brief(glmNb("y ~ x", { y: [1, null, 3, 0, 12, 4, 9], x: [1, 2, 3, 4, 5, 6, 7] } as any)));
t("= rows left out", () => brief(glmNb("y ~ x", { y: [1, 3, 0, 12, 4, 9], x: [1, 3, 4, 5, 6, 7] })));
t("NaN x (formula)", () => brief(glmNb("y ~ x", { y: [1, 5, 3, 0, 12, 4, 9], x: [1, NaN, 3, 4, 5, 6, 7] })));
t("Inf y", () => brief(glmNb("y ~ x", { y: [1, Infinity, 3, 0, 12, 4, 9], x: [1, 2, 3, 4, 5, 6, 7] })));
t("Inf x", () => brief(glmNb("y ~ x", { y: [1, 2, 3, 0, 12, 4, 9], x: [1, 2, 3, 4, 5, 6, Infinity] })));
t("NaN y (matrix)", () => brief(glmNb([1, 2, 3, 4, 5, 6, 7], [1, NaN, 3, 0, 12, 4, 9])));
t("matrix = formula", () => { const a = glmNb([1, 3, 4, 5, 6, 7], [1, 3, 0, 12, 4, 9]); const b = glmNb("y ~ x", { y: [1, 3, 0, 12, 4, 9], x: [1, 3, 4, 5, 6, 7] }); return [a.coefficients, b.coefficients, a.theta, b.theta, a.twoLogLik - b.twoLogLik]; });
t("matrix 2 columns, no intercept", () => brief(glmNb([[1, 1], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7]], [1, 3, 0, 12, 4, 9], { intercept: false })));
t("matrix aliased column", () => brief(glmNb([[1, 2], [3, 6], [4, 8], [5, 10], [6, 12], [7, 14]], [1, 3, 0, 12, 4, 9])));
t("empty", () => brief(glmNb("y ~ x", { y: [], x: [] })));
t("non-integer y", () => brief(glmNb("y ~ x", { y: [1.5, 3.2, 0, 12.7, 4.1, 9.9, 0.3, 22.5], x: [1, 3, 4, 5, 6, 7, 8, 9] })));
t("string y", () => brief(glmNb("y ~ x", { y: ["a", "b", "c"], x: [1, 3, 4] })));

console.log("\n== extreme overdispersion (theta small)");
t("one huge count", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1e6] })));
t("one huge count 1e12", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1e12] })));
t("one huge count 1e15", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1e15] })));
t("one huge count 1e100", () => brief(glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1e100] })));
t("spread 1..1e12", () => brief(glmNb("y ~ x", { y: [1, 10, 1e4, 3, 1e8, 0, 1e12, 5, 1e6, 0], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })));
t("fixture dz (many zeros)", () => brief(glmNb("y ~ x", fx.data.dz)));
t("fixture du (underdispersed)", () => brief(glmNb("y ~ x", fx.data.du)));

console.log("\n== links");
for (const link of ["log", "sqrt", "identity"] as const) t(`link ${link}`, () => brief(glmNb("Days ~ Age + z", d, { link })));
t("identity, means leave the range", () => brief(glmNb("y ~ x", { y: [0, 0, 0, 1, 0, 2, 9, 14, 30, 55], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, { link: "identity" })));
t("sqrt, steep", () => brief(glmNb("y ~ x", { y: [0, 0, 0, 1, 0, 2, 9, 14, 30, 55], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, { link: "sqrt" })));
t("identity decreasing", () => brief(glmNb("y ~ x", { y: [55, 30, 14, 9, 2, 0, 1, 0, 0, 0], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, { link: "identity" })));
t("inverse link (glmNb)", () => brief(glmNb("Days ~ Age", d, { link: "inverse" as any })));
t("bad link", () => brief(glmNb("Days ~ Age", d, { link: "nolink" as any })));
t("start", () => brief(glmNb("Days ~ z", d, { start: [2.5, 0] })));
t("start bad length", () => brief(glmNb("Days ~ z", d, { start: [2.5] })));
t("unknown option", () => brief(glmNb("Days ~ z", d, { epsilon: 1e-3 } as any)));
t("family option", () => brief(glmNb("Days ~ z", d, { family: "poisson" } as any)));

console.log("\n== size and speed");
for (const [n, th] of [[1e4, 1.5], [1e5, 1.5], [1e6, 0.7]] as const) {
  seed = 99;
  const x = Array.from({ length: n }, () => unif() * 2 - 1);
  const g = Array.from({ length: n }, (_, i) => `g${i % 4}`);
  const y = x.map((v, i) => rnb(Math.exp(1 + 0.5 * v + 0.2 * (i % 4)), th));
  t(`n = ${n}`, () => { const f = glmNb("y ~ x + g", { y, x, g }); return { b: f.coefficients, th: f.theta, se: f.seTheta, it: f.iter, w: f.warnings }; });
  if (n === 1e5) t(`thetaMl n = ${n}, large counts`, () => thetaMl(y.map((v) => v * 1000), x.map((v, i) => 1000 * Math.exp(1 + 0.5 * v + 0.2 * (i % 4)))));
}
{
  seed = 7;
  const L = 300, n = 3000;
  const f = Array.from({ length: n }, (_, i) => `L${i % L}`);
  const eff = Array.from({ length: L }, () => unif() * 2);
  const y = f.map((_, i) => rnb(Math.exp(eff[i % L]!), 2));
  t(`${L} levels`, () => { const r = glmNb("y ~ f", { y, f }); return { th: r.theta, se: r.seTheta, rank: r.rank, it: r.iter, w: r.warnings }; });
}

console.log("\n== a fit at the Poisson limit, downstream");
{
  const du = fx.data.du as Record<string, number[]>;
  const data = { ...du, g: du.y!.map((_, i) => (i % 2 ? "a" : "b")) };
  const f = glmNb("y ~ x + g", data);
  const p = glm("y ~ x + g", data, { family: "poisson" });
  const f0 = glmNb("y ~ 1", data);
  t("fit", () => brief(f));
  t("poisson", () => ({ b: p.coefficients, dev: p.deviance, aic: p.aic, ll: 2 * p.rank - p.aic }));
  t("summary", () => { const s = glmSummary(f), q = glmSummary(p); return { disp: s.dispersion, se: s.stdError, sePois: q.stdError, p: s.pValue, pPois: q.pValue }; });
  t("confint", () => [glmConfint(f), glmConfint(p)].map((c: any) => c.lower ?? c));
  t("anova 1", () => { const a: any = glmAnova(f, { test: "Chisq" }); return { dev: a.deviance ?? a.rows ?? a, w: a.warnings }; });
  t("glmNbAnova", () => glmNbAnova(f0, f));
  t("drop1", () => drop1(f, data, { test: "Chisq" }));
  t("add1", () => add1(f0, data, { scope: "~ x + g", test: "Chisq" }));
  t("step", () => { const s: any = step(f, data); return { terms: s.fit.termLabels, th: s.fit.theta, w: s.warnings ?? s.fit.warnings }; });
  t("extractAIC", () => [extractAIC(f), extractAIC(p), f.aic, p.aic]);
  t("predict", () => [glmPredict(f, { newdata: { x: [1, 2], g: ["a", "b"] }, type: "response", seFit: true } as any), glmPredict(p, { newdata: { x: [1, 2], g: ["a", "b"] }, type: "response", seFit: true } as any)]);
  t("residuals", () => [glmResiduals(f, "deviance").slice(0, 3), glmResiduals(p, "deviance").slice(0, 3), glmResiduals(f, "pearson").slice(0, 3), glmResiduals(p, "pearson").slice(0, 3)]);
  t("influence", () => [glmCooksDistance(f).slice(0, 3), glmCooksDistance(p).slice(0, 3), glmRstudent(f).slice(0, 3), glmRstudent(p).slice(0, 3)]);
  t("emmeans", () => [emmSummary(emmeans(f, "~ g", { type: "response" })), emmSummary(emmeans(p, "~ g", { type: "response" }))].map((s: any) => s.rows ?? s));
  t("vcovHC", () => [vcovHC(f, { type: "HC3" }).vcov[0], vcovHC(p, { type: "HC3" }).vcov[0]]);
  t("coeftest", () => [coeftest(f).pValue, coeftest(p).pValue]);
  t("thetaMl(fit)", () => [thetaMl(f), thetaMd(f), thetaMm(f)]);
  t("format", () => format(f));
  t("format summary", () => format(glmSummary(f)));
  t("glm theta = Infinity = poisson", () => { const g = glm("y ~ x + g", data, { family: negativeBinomial(Infinity) }); return { b: g.coefficients.map((v, j) => v - p.coefficients[j]!), dev: g.deviance - p.deviance, aic: g.aic - p.aic, disp: glmSummary(g).dispersion }; });
  t("glm theta = Infinity sqrt", () => { const g = glm("y ~ x", data, { family: negativeBinomial(Infinity, "sqrt") }); const q = glm("y ~ x", data, { family: { family: "poisson", link: "sqrt" } }); return { b: g.coefficients.map((v, j) => v - q.coefficients[j]!), dev: g.deviance - q.deviance, aic: g.aic - q.aic }; });
}
console.log("\n== thetaMd / thetaMm at their ends");
t("md no root", () => thetaMd([1, 2, 3, 4], [1.1, 2.1, 2.9, 3.9], 2));
t("mm no root", () => thetaMm([1, 2, 3, 4], [1.1, 2.1, 2.9, 3.9], 2));
t("ml no root", () => thetaMl([1, 2, 3, 4], [1.1, 2.1, 2.9, 3.9]));
t("md dfr tiny", () => thetaMd([1, 20, 3, 40], [10, 10, 10, 10], 1e-300));
t("mm dfr tiny", () => thetaMm([1, 20, 3, 40], [10, 10, 10, 10], 1e-300));
t("md dfr just below Poisson deviance", () => thetaMd([1, 20, 3, 40], [10, 10, 10, 10], 80));
t("mm dfr just below Poisson Pearson", () => thetaMm([1, 20, 3, 40], [10, 10, 10, 10], 123.89999999));
t("mm dfr = Poisson Pearson", () => thetaMm([1, 20, 3, 40], [10, 10, 10, 10], 123.9));
t("dfr 0 / NaN / Inf", () => [0, NaN, Infinity].map((v) => { try { return thetaMd([1, 20, 3, 40], [10, 10, 10, 10], v).theta; } catch (e) { return (e as Error).message; } }));
t("ml all zeros", () => thetaMl([0, 0, 0], [1, 1, 1]));
t("ml mu 0", () => thetaMl([0, 1, 5], [0, 1, 1]));
t("ml lengths", () => thetaMl([0, 1, 5], [1, 1]));
t("ml y huge", () => thetaMl([1e200, 3e200, 1e199, 5e200], [1e200, 1e200, 1e200, 1e200]));
t("ml y 1e150", () => thetaMl([1e150, 3e150, 1e149, 5e150], [1e150, 1e150, 1e150, 1e150]));
t("ml y 1e100", () => thetaMl([1e100, 3e100, 1e99, 5e100], [1e100, 1e100, 1e100, 1e100]));
t("ml y 1e10", () => thetaMl([1e10, 3e10, 1e9, 5e10], [1e10, 1e10, 1e10, 1e10]));
t("md y 1e200", () => thetaMd([1e200, 3e200, 1e199, 5e200], [1e200, 1e200, 1e200, 1e200], 3));
t("mm y 1e200", () => thetaMm([1e200, 3e200, 1e199, 5e200], [1e200, 1e200, 1e200, 1e200], 3));
t("md y 1e10", () => thetaMd([1e10, 3e10, 1e9, 5e10], [1e10, 1e10, 1e10, 1e10], 3));
t("mm y 1e10", () => thetaMm([1e10, 3e10, 1e9, 5e10], [1e10, 1e10, 1e10, 1e10], 3));
t("ml zeros and mu 1e16", () => thetaMl([0, 0, 3e16, 1e16, 5e17], [1e16, 1e16, 1e16, 1e16, 1e16]));
t("ml zeros and mu 1e12", () => thetaMl([0, 0, 3e12, 1e12, 5e13], [1e12, 1e12, 1e12, 1e12, 1e12]));
t("ml zeros and mu 1e8", () => thetaMl([0, 0, 3e8, 1e8, 5e9], [1e8, 1e8, 1e8, 1e8, 1e8]));
t("ml weights 1e300 and mu 1e10", () => thetaMl([1e10, 3e10, 1e9, 5e10], [1e10, 1e10, 1e10, 1e10], { weights: [1e300, 1e300, 1e300, 1e300] }));
