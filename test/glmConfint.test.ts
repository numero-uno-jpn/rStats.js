// Profile likelihood confidence intervals of glm (oracle/glmconfint.R). rStats.js computes the exact limits; R
// interpolates a spline through the profile, so the limits are compared with the exact references of the fixture
// (computed in R with fits converged to rounding), relative to the standard error of the coefficient.
import { describe, expect, it } from "vitest";
import { glm, glmConfint, glmSummary, type GlmResult } from "../src/index.js";
import { glmArgs } from "./helpers/glm.js";
import { arg, defined, htestSuite, type HTestCase } from "./helpers/htest.js";

const fits = new WeakMap<HTestCase["args"], GlmResult>();
function fitOf(a: HTestCase["args"]): GlmResult {
  let f = fits.get(a);
  if (f === undefined) {
    const { x, y, options } = glmArgs(a);
    f = glm(x, y, options);
    fits.set(a, f);
  }
  return f;
}

/** 0-based indices of the coefficients of a case (the fixture's parm is 1-based) */
const parmOf = (a: HTestCase["args"]) => arg.vec(a.parm)?.map((j) => j - 1);

/** Standard errors of the coefficients of a case, in the order of its limits */
function seOf(c: HTestCase): number[] {
  const fit = fitOf(c.args);
  const s = glmSummary(fit);
  const se = fit.coefficients.map(() => NaN);
  const piv = fit.qr!.pivot.slice(0, fit.rank);
  piv.forEach((j, k) => (se[j] = s.stdError[k]!));
  return (parmOf(c.args) ?? se.map((_, j) => j)).map((j) => se[j]!);
}

htestSuite({
  name: "glmConfint",
  call: (a) => {
    const ci = glmConfint(fitOf(a), defined({ parm: parmOf(a), level: arg.num(a.level), test: arg.str<"LRT" | "Rao">(a.test) }));
    return { confLower: ci.lower, confUpper: ci.upper };
  },
  tolerance: 1e-10,
  scale: { confLower: seOf, confUpper: seOf },
});

// 1.47.0 (W1 numerics, experiments/w147/w1num): prior weights all multiplied by s. The profile is computed with the
// weights divided by a power of 2 and the cutoff moved by its square root under a fixed dispersion. R stops with an
// error for s = 1e-10 and 1e100 (experiments/w147/w1/01-batch.txt). Expected: the closed forms of intercept-only
// fits (mpmath, experiments/w147/w1num/c1-closed.{py,txt}).
describe("glmConfint with the prior weights scaled by a common factor", () => {
  const rel = (a: number, b: number): number => Math.abs(a / b - 1);
  const pois = (s: number) => glmConfint(glm([[], [], [], []], [1, 2, 3, 4], { family: "poisson", weights: [s, s, s, s] }));
  it("gives the limits for weights far above 1 (were NaN)", () => {
    // the cutoff needs a deviance change of 3.8e-100: the limits are the estimate log 2.5 to double precision
    for (const s of [1e100, 1e300]) {
      const r = pois(s);
      expect(Math.abs(r.lower[0]! - Math.log(2.5))).toBeLessThan(5e-16);
      expect(r.upper[0]).toBe(r.lower[0]);
    }
    // (the interpolated inverse profile of a small cutoff, #179: to 2e-10 of the distance from the estimate; the lower
    // limit is 8.7e-11 of it off on macOS arm64 and 1.07e-10 on Linux x86_64, Node 24: the last bits of the fits)
    const r = pois(1e7);
    expect(Math.abs(r.lower[0]! - 0.91609472907306054422)).toBeLessThan(2e-10 * 1.96e-4);
    expect(Math.abs(r.upper[0]! - 0.91648672187038683957)).toBeLessThan(2e-10 * 1.96e-4);
    const b = glmConfint(glm([[], [], [], []], [0, 1, 0, 1], { family: "binomial", weights: [1e100, 1e100, 1e100, 1e100] }));
    expect(rel(b.lower[0]!, -1.9599639845400542355e-50)).toBeLessThan(1e-9);
    expect(rel(b.upper[0]!, 1.9599639845400542355e-50)).toBeLessThan(1e-9);
  });
  it("gives the limits for weights far below 1 where the profile can be computed, NaN beyond", () => {
    // the upper limits (22.3 and 690.0 from the estimate 0.916); the lower ones, -1.9e9 and -1.9e299, are where the
    // fitted mean exp(b) is 0 in double precision
    const a = pois(1e-10);
    expect(rel(a.upper[0]!, 22.292261595588212514)).toBeLessThan(1e-14);
    expect(a.lower[0]).toBeNaN();
    const b = pois(1e-300);
    expect(rel(b.upper[0]!, 690.0419385522117352)).toBeLessThan(1e-14);
    expect(b.lower[0]).toBeNaN();
    // the profile of each coefficient needs a deviance change of 3.8e10 (the intercept near -8.7e8): NaN, where the
    // iterations far out stopped at a point that is no maximum and the lower limit of the intercept was -116.7
    const y = [2, 3, 6, 7, 8, 9, 10, 12, 15];
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const c = glmConfint(glm(x, y, { family: "poisson", weights: x.map(() => 1e-10) }));
    expect([...c.lower, ...c.upper].every(Number.isNaN)).toBe(true);
    const d = glmConfint(glm(x, y, { family: "poisson", weights: x.map(() => 1e100) }));
    const f = glmConfint(glm(x, y, { family: "poisson" }));
    for (let j = 0; j < 2; j++) {
      expect(d.upper[j]).toBe(d.lower[j]);
      // the estimate between the limits of weights 1, its distance from them 1e-50 times theirs
      expect(d.lower[j]! > f.lower[j]! && d.lower[j]! < f.upper[j]!).toBe(true);
    }
  });
  it("leaves the limits of an estimated dispersion unchanged", () => {
    const x = [1, 2, 3, 4, 5, 6];
    const y = [1.2, 2.3, 2.9, 4.4, 5.1, 6.8];
    const ref = glmConfint(glm(x, y, { family: "Gamma" }));
    for (const s of [1e-300, 1e-10, 1e100, 1e300]) {
      const r = glmConfint(glm(x, y, { family: "Gamma", weights: x.map(() => s) }));
      for (let j = 0; j < 2; j++) {
        expect(rel(r.lower[j]!, ref.lower[j]!)).toBeLessThan(1e-13);
        expect(rel(r.upper[j]!, ref.upper[j]!)).toBeLessThan(1e-13);
      }
    }
  });
});

describe("glmConfint: every limit a root of the profile (1.47.0, D1500)", () => {
  it("a flat profile (separated data) gives an infinite limit; the other limits are roots as before", () => {
    // y = 0, 0, 0, 1, 1, 1 on x = 1..6: the slope's upper limit was 745.14 (where exp(-eta) underflows), z 0 there
    const sep = glmConfint(glm("y ~ x", { y: [0, 0, 0, 1, 1, 1], x: [1, 2, 3, 4, 5, 6] }, { family: "binomial" }));
    expect(sep.upper[1]).toBe(Infinity);
    expect(sep.lower[1]).toBeCloseTo(0.7352983031544068, 12);
    const quasi = glmConfint(glm("y ~ x", { y: [0, 0, 0, 1, 1, 1], x: [1, 2, 3, 3, 4, 5] }, { family: "binomial" }));
    expect(quasi.lower[0]).toBe(-Infinity);
    expect(quasi.upper[1]).toBe(Infinity);
    // an ordinary fit: unchanged (the TSDoc example's limits)
    const f = glmConfint(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
    expect(f.lower[0]).toBeCloseTo(-15.124, 2);
    expect(f.upper[1]).toBeCloseTo(4.1592, 3);
  });
  it("an exact fit: the Wald limits (the deviance cannot resolve the profile)", () => {
    const x = [1, 2, 3, 4, 5, 6];
    const fit = glm("y ~ x", { y: [2, 2, 2, 2, 2, 2], x }, { family: "Gamma" });
    const c = glmConfint(fit);
    // symmetric about the estimate of the converged fit (to rounding), the half-width 1.96 standard errors of rounding
    // residue (were 1.39e-17 and 3.70e-17 about 3.67e-17, z -2 and 3.27 there)
    const mid = (c.lower[1]! + c.upper[1]!) / 2, half = (c.upper[1]! - c.lower[1]!) / 2;
    expect(half > 0 && half < 1e-15).toBe(true);
    expect(Math.abs(mid - fit.coefficients[1]!)).toBeLessThan(1e-15);
    expect(c.upper[0]! - c.lower[0]!).toBeLessThan(1e-14);
  });
  it("a profile that levels off before the cutoff gives an infinite limit (separated poisson data far out)", () => {
    const c = glmConfint(glm("y ~ x", { y: [0, 0, 0, 0, 0, 3], x: [1, 2, 3, 4, 5, 6] }, { family: "poisson" }));
    // were -4.7e14 and 8.2e13, where z is -2.14 and 1.27 for the cutoffs -1.96 and 1.96, then NaN (a jump of the
    // computed profile); from 1.47.0 (W3, UNRESOLVED-models-1) the profile's level stretch is seen before the fits
    // leave the double range: the zeros fitted ever closer as the slope grows, the limits infinite
    expect(c.lower[0]).toBe(-Infinity);
    expect(c.upper[1]).toBe(Infinity);
    expect(c.lower[1]).toBeCloseTo(0.7355939413096605, 10);
    // (the root in 40 digits by mpmath; it was -3.8781473235691966 until 1.49.3)
    expect(c.upper[0]).toBeCloseTo(-3.878147325919337, 10);
  });

  it("a profile that levels off below the cutoff gives an infinite limit (inverse Gaussian, log link, a group)", () => {
    // fuzz135-models case 1875 (experiments/w147/w3/33-confint-glm.R): the profile of gb stays at 1.27 < 1.96 as the
    // group's mean grows (its deviance tends to sum 1/y); it was 1178 standard errors out, where the means overflow
    const y = [4.822, 2.725, 3.728, 1.538, 0.282, 0.342, 0.594, 0.564, 1.45, 7.311, 1.194, 0.349, 1.473, 3.265, 0.426, 0.931, 9.415, 1.57, 2.019, 2.687,
      1.05, 1.742, 1.188, 2.787, 1.21, 1.462, 3.026, 0.354, 1.691, 2.531, 0.833, 3.061, 0.269, 1.31, 2.449, 3.544, 0.239, 1.408, 0.941, 1.679];
    const g = "bbbaabaaabaabaabbbaababaaabaaaaaabaabaab".split("");
    const h = "ppqqpqpppqpppqqqqqqpqpqqqpqqqqpqpqqqqppq".split("");
    const c = glmConfint(glm("y ~ g * h", { y, g, h }, { family: { family: "inverse.gaussian", link: "log" } }));
    expect(c.upper[1]).toBe(Infinity);
    expect(Number.isFinite(c.lower[1]!)).toBe(true);
  });
});
