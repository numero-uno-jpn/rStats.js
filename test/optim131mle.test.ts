// 1.31.0: stats4::mle against R (experiments/optim131-mle1..4.json, optim131-log.md 6): estimates and vcov to optim's
// stopping, the profile grid and z, confint by R's interpolation (method "spline") and the exact roots (the default).
import { describe, expect, it } from "vitest";
import { mle, mleConfint, mleProfile, mleSummary } from "../src/models/mle.js";
import { lgamma } from "../src/special/gamma.js";
import { experimentR } from "./helpers/experimentFixture.js";

const read = (f: string): any => experimentR(f);
const M1 = read("optim131-mle1"), M2 = read("optim131-mle2"), M3 = read("optim131-mle3");
const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ys = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
const dpoisLog = (y: number, l: number): number => y * Math.log(l) - l - lgamma(y + 1);
const nLL = (p: Record<string, number>): number => -ys.reduce((s, v) => s + dpoisLog(v, p.lambda!), 0);
const mll1 = (p: Record<string, number>): number => {
  if (!(p.ymax! > 0 && p.xhalf! > 0)) return NaN;
  return -ys.reduce((s, v, i) => s + dpoisLog(v, p.ymax! / (1 + xs[i]! / p.xhalf!)), 0);
};
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.max(1, Math.abs(b));

describe("mle", () => {
  it("one parameter: estimate, vcov, logLik, AIC, BIC", () => {
    const f = mle(nLL, { start: { lambda: 5 }, nobs: 11 });
    const r = M1.fit0.value;
    expect(rel(f.coef.lambda!, r.coef.lambda)).toBeLessThan(1e-6);
    expect(rel(f.vcov[0]![0]!, r.vcov[0][0])).toBeLessThan(1e-4);
    expect(rel(f.logLik, r.logLik)).toBeLessThan(1e-10);
    expect(rel(f.aic, r.AIC)).toBeLessThan(1e-10);
    expect(f.bic).toBeCloseTo(f.aic + (Math.log(11) - 2), 10);
    expect(mleSummary(f).stdError[0]).toBeCloseTo(r.se, 4);
  });
  it("two parameters with the default starts of R's function (ymax 15, xhalf 6)", () => {
    const f = mle(mll1, { start: { ymax: 15, xhalf: 6 } });
    const r = M1.fit_mll1.value;
    expect(rel(f.coef.ymax!, r.coef.ymax)).toBeLessThan(1e-5);
    expect(rel(f.coef.xhalf!, r.coef.xhalf)).toBeLessThan(1e-5);
    expect(rel(f.logLik, r.logLik)).toBeLessThan(1e-9);
    // (R's vcov inverts optim's finite-difference Hessian; the same differences here agree to 4e-8)
    r.vcov.flat().forEach((v: number, i: number) => expect(rel(f.vcov.flat()[i]!, v), `vcov ${i}`).toBeLessThan(1e-3));
  });
  it("fixed parameters and errors", () => {
    const f = mle(mll1, { start: { ymax: 15, xhalf: 6 }, fixed: { xhalf: 6 } });
    expect(f.coef.xhalf).toBe(6);
    expect(f.free).toEqual(["ymax"]);
    expect(rel(f.coef.ymax!, M1.fit_mll1_fixed.value.coef.ymax)).toBeLessThan(1e-5);
    expect(() => mle(mll1, { start: { ymax: 15, xhalf: 6 }, fixed: { zzz: 1 } })).toThrow("some named values are not arguments to the supplied log-likelihood");
  });
});

describe("mle profile and confint", () => {
  const f = mle(mll1, { start: { ymax: 15, xhalf: 6 } });
  it("the grid: steps of del se, until |z| >= zmax", () => {
    const pr = mleProfile(f);
    const r = M2.prof_default.value;
    expect(pr[0]!.z.length).toBe(r.ymax.z.length);
    pr[0]!.z.forEach((z, i) => expect(Math.abs(z - r.ymax.z[i]), `z ${i}`).toBeLessThan(2e-4));
    expect(pr[1]!.z.length).toBe(r.xhalf.z.length);
  });
  it("confint: R's interpolation with method spline; the exact roots by default", () => {
    const sp = mleConfint(f, { method: "spline" });
    const r = M2.ci_default.value.ci;
    expect(Math.abs(sp.lower[0]! - r[0][0])).toBeLessThan(1e-3);
    expect(Math.abs(sp.upper[0]! - r[0][1])).toBeLessThan(1e-3);
    const ex = mleConfint(f);
    // the exact roots found in the research (log 6): ymax (17.881511, 34.618629), xhalf (1.6614239, 6.4784498)
    expect(Math.abs(ex.lower[0]! - 17.881511)).toBeLessThan(1e-4);
    expect(Math.abs(ex.upper[0]! - 34.618629)).toBeLessThan(1e-4);
    expect(Math.abs(ex.lower[1]! - 1.6614239)).toBeLessThan(1e-5);
    expect(Math.abs(ex.upper[1]! - 6.4784498)).toBeLessThan(1e-5);
    const r90 = M2.ci_level90.value;
    const s90 = mleConfint(f, { method: "spline", level: 0.9 });
    expect(Math.abs(s90.lower[0]! - r90[0][0])).toBeLessThan(1e-3);
    // a level beyond the profile on one side: NaN there (R: NA on both sides; the lower side's profile reaches -3.33)
    const c999 = mleConfint(f, { level: 0.999 });
    expect(c999.upper[0]).toBeNaN();
    expect(c999.lower[0]).toBeGreaterThan(14);
  });
  it("the binomial near its bound: the exact root (R's interpolation is 87% off there)", () => {
    const bin = (p: Record<string, number>) => -(Math.log(10) + Math.log(p.p!) + 9 * Math.log(1 - p.p!));
    const fb = mle(bin, { start: { p: 0.5 }, lower: { p: 1e-6 }, upper: { p: 1 - 1e-6 } });
    const ci = mleConfint(fb);
    expect(Math.abs(ci.lower[0]! - 0.0059911)).toBeLessThan(1e-5);
    expect(Math.abs(ci.upper[0]! - 0.3716358)).toBeLessThan(1e-5);
    expect(M3.bin95.confint[0]).toBeCloseTo(0.0111830762568427, 12);
  });
});
