// The examples of the analysis guide's ninth chapter (docs/guide/09-optimisation.md and its Japanese version, 1.31.0)
// against R (test/fixtures/guide09.json from oracle/guide09.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { constrOptim, nlm, nlminb, polyroot } from "../src/entries/numerics.js";
import { getInitial, mle, mleConfint, mleSummary, nls, SSmicmen } from "../src/entries/regression.js";
import { dgamma, dpois } from "../src/entries/distributions.js";
import { solve } from "../src/entries/linalg.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide09.json", import.meta.url), "utf8")) as Record<string, any>;
const flat = (m: unknown): number[] => ([] as unknown[]).concat(m as unknown[]).flat(3).map(Number);
const close = (a: readonly number[], b: unknown, tol: number): void => {
  const e = flat(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => expect(Math.abs(v - e[i]!) / Math.max(1e-300, Math.abs(e[i]!)), `[${i}] ${v} vs ${e[i]}`).toBeLessThan(tol));
};
const sum = (v: number[]): number => v.reduce((a, b) => a + b, 0);

describe("analysis guide 9: optimisation and likelihood", () => {
  const precip = r.precip as number[];
  const nll = (p: number[]): number => -sum(precip.map((v) => dgamma(v, p[0]!, { rate: p[1]!, log: true }) as number));
  it("1. a gamma distribution by maximum likelihood (precip): nlm on the log scale, nlminb with bounds", () => {
    const a = nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true });
    // nlm stops at its gradient tolerance (gradtol 1e-6): R's estimate is 1.6e-5 from the exact optimum (from the
    // score equation log(a) - digamma(a) = log(mean) - mean(log x)), rStats.js's 1.4e-7
    close(a.estimate, r.nlm.est, 3e-5);
    close(a.estimate.map(Math.exp), [4.717079726541279, 0.13521522557653132], 1e-6);
    // (the chapter's standard errors, printed to 5 digits)
    close(solve(a.hessian!).map((row, i) => Math.sqrt(row[i]!)), [0.16323, 0.17224], 1e-3);
    close([a.minimum], [r.nlm.min], 1e-10);
    expect(a.code).toBe(r.nlm.code);
    // (R's Hessian from nlm's finite differences at its own estimate: 1.2e-4 observed)
    close(a.hessian!.flat(), r.nlm.hess, 1e-3);
    const b = nlminb([1, 1], nll, { lower: [1e-8, 1e-8] });
    // within about 1e-7 of the exact optimum, as R's (the stopping point moves with the last digits of Math.log and
    // Math.exp, which differ between Node versions: 6e-10 on Node 24, 6e-8 on Node 22)
    close(b.par, r.nlminb.par, 3e-7);
    close(b.par, [4.717079726541279, 0.13521522557653132], 2e-7);
    close([b.objective], [r.nlminb.obj], 1e-12);
    expect(b.convergence).toBe(0);
    close(a.estimate.map(Math.exp), b.par, 3e-5);
  });
  it("2. a quadratic programme with linear constraints (constrOptim's help)", () => {
    const f = (b: number[]): number => -5 * b[1]! + 0.5 * sum(b.map((v) => v * v));
    const g = (b: number[]): number[] => [b[0]!, b[1]! - 5, b[2]!];
    const ui = [[-4, -3, 0], [2, 1, 0], [0, -2, 1]];
    const c = constrOptim([2, -1, -1], f, ui, [-8, 2, 0], { grad: g });
    close(c.par, r.constr.par, 1e-6);
    close([c.value], [r.constr.value], 1e-8);
    expect(c.outerIterations).toBe(r.constr.outer);
    close([c.barrierValue], [r.constr.barrier], 1e-4);
  });
  it("3. stats4::mle (its help's example)", () => {
    const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
    const LL = (p: Record<string, number>): number => -sum(y.map((v, i) => dpois(v, p.ymax! / (1 + x[i]! / p.xhalf!), { log: true }) as number));
    const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } });
    close([fit.coef.ymax!, fit.coef.xhalf!], r.mle.coef, 1e-5);
    const s = mleSummary(fit);
    close(s.stdError, r.mle.se, 1e-4);
    close([s.m2logL, fit.aic, fit.logLik], [r.mle.m2logL, r.mle.AIC, r.mle.logLik], 1e-10);
    // R's confint interpolates its profile (method "spline"); rStats.js's default solves for the exact roots
    const sp = mleConfint(fit, { method: "spline" });
    close([sp.lower[0]!, sp.lower[1]!, sp.upper[0]!, sp.upper[1]!], r.mleCi, 1e-4);
    const ex = mleConfint(fit);
    close([ex.lower[0]!, ex.upper[0]!, ex.lower[1]!, ex.upper[1]!], [17.881511, 34.618629, 1.6614239, 6.4784498], 1e-6);
  });
  it("4. a self-starting model (Puromycin, treated)", () => {
    const d = { conc: r.puro.conc, rate: r.puro.rate };
    const gi = getInitial("rate ~ SSmicmen(conc, Vm, K)", d);
    close([gi.Vm!, gi.K!], [r.getInitial.Vm, r.getInitial.K], 1e-6);
    const fm = nls("rate ~ SSmicmen(conc, Vm, K)", d);
    // (R's nls stops at its relative-offset tolerance 1e-5: 2e-7 here)
    close([fm.coefficients.Vm!, fm.coefficients.K!], r.nls.coef, 1e-6);
    close(SSmicmen([0.02, 0.1, 1], 212.7, 0.0641).value, r.ssmicmen, 1e-14);
  });
  it("5. polyroot: the roots of an AR(2) characteristic polynomial", () => {
    const p = polyroot([1, -1.5, 0.75]);
    // rStats.js sorts by modulus, then argument (the conjugate with the negative imaginary part first)
    close(p.re, r.polyroot.re, 1e-14);
    close(p.im.slice().sort((a, b) => b - a), r.polyroot.im, 1e-14);
    close(p.re.map((v, i) => Math.hypot(v, p.im[i]!)), r.polyroot.mod, 1e-14);
  });
});
