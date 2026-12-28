// Faults found by the differential fuzzing of 1.49.3 (rstats-fuzz, trial night of 2026-12-25). The coefficients are
// those of R 4.6.2 on the same data; the roots are exact.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { rq, rqSummary } from "../src/models/rq.js";
import { arima, minRootModulus } from "../src/timeseries/arima.js";
import { polyroot } from "../src/numerics/polyroot.js";
import { predictSmoothSpline, smoothSpline } from "../src/smoothing/smoothSpline.js";

const near = (a: readonly number[], b: readonly number[], tol: number) => a.forEach((v, i) => expect(Math.abs(v / b[i]! - 1)).toBeLessThan(tol));

describe("glm: a row fitted at a mean near 0", () => {
  it("poisson: the working response does not overflow", () => {
    const d = { x: [12.4, 11.966666666666667, 12.5, 12.566666666666668, 12.066666666666668, 12.533333333333333, 1243.3333333333333], y: [7, 30, 3, 2, 20, 10, 4], w: [25, 32.9, 4.84, 6.03, 15.6, 31, 0.0416] };
    const f = glm("y ~ x", d, { family: "poisson", weights: "w" });
    expect(f.converged).toBe(true);
    near(Object.values(f.coefficients), [9.90044323, -0.58285557], 1e-7);
  });
  it("poisson: its rounding does not reach the other rows", () => {
    const d = { x: [10000, 120, 91, 130], g: ["control", "control", "mid", "mid"], y: [1, 2, 0, 1], w: [0.046, 0.0039, 3.9, 74] };
    const f = glm("y ~ x + g", d, { family: "poisson", weights: "w" });
    expect(f.converged).toBe(true);
    near(Object.values(f.coefficients), [-167.23726544, 0.01673939, 165.03407908], 1e-6);
  });
  it("binomial: separated data give a fit with warnings, not an error", () => {
    const d = { x1: [0.9, 0.57, -0.88, 1.3, 0.11, 0.14, -1.1, -1.1], x2: [121, 147, 106, 122, 134, 98, 108, 105], g: ["no", "no", "yes", "unknown", "no", "yes", "unknown", "unknown"], y: [1, 1, 0, 1, 1, 0, 0, 1] };
    const f = glm("y ~ x1 + x2 + g + x2:g", d, { family: "binomial" });
    expect(f.deviance).toBeLessThan(1e-6);
    expect(f.warnings.join()).toContain("numerically 0 or 1");
  });
  it("binomial: a step cut to nothing is not convergence", () => {
    const d = { x1: [2.2, 1.8, 1.4000000000000001, 2.9000000000000004, 2.5, 2.3000000000000003, 2.2, 2], x2: [0.75, -2.16, 0.53, 0.66, 1.02, 1.25, 1.79, 0.53], g: ["b", "a", "a", "b", "b", "a", "b", "b"], y: [0, 0, 0, 1, 1, 1, 0, 1] };
    const f = glm("y ~ x1 + x2 + g + x2:g", d, { family: "binomial" });
    // (the maximum is a deviance of 0; a fit that stops above the null deviance is not "converged")
    if (f.deviance > 1e-3) expect(f.converged).toBe(false);
  });
  it("binomial: a fit that ends above an earlier iterate is not converged", () => {
    const d = { x1: [0.69, 1.04, 0.47, 0.6, 1.37, 0.77, 0.73, 0.58, 0.92, 0.86, 0.89, 1.03, 0.77, 0.55, 1.22], x2: [3, 8, 4, 3, 10, 6, 3, 4, 6, 4, 6, 8, 5, 1, 9], g: [..."CCCCCBBBDDDDAAA"], y: [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1] };
    const f = glm("y ~ x1 + x2 + g + x2:g", d, { family: "binomial", link: "probit" });
    // (the maximum is a deviance of 0)
    if (f.deviance > 1e-3) expect(f.converged).toBe(false);
  });
});

describe("minRootModulus", () => {
  it("a last coefficient near 0", () => {
    for (const [c, m] of [[[-1e-3, -6.7e-24], 1000], [[1e-3, -6.7e-24], 1000], [[-0.5, -1e-20], 2], [[-0.5, 0.06, -1e-16, 1e-30], 10 / 3]] as const) near([minRootModulus(c)], [m], 1e-9);
    const r = polyroot([1, -1e-3, -6.7e-24]);
    near([Math.hypot(r.re[0]!, r.im[0]!)], [1000], 1e-9);
  });
  it("a seasonal polynomial whose eigenvalues did not converge", () => {
    near([minRootModulus([0.013944677452116349, -0.33244639807272214, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2534595541669396, 0.003534411730015185, -0.08426171583991708])], [1.121177252], 1e-9);
  });
});

describe("arima", () => {
  it("ML with a seasonal AR part", () => {
    const y = [131, 134, 138, 136, 132, 108, 131, 129, 79, 135, 124, 107, 130, 151, 92, 121, 116, 113, 143, 120, 85, 151, 121, 97, 127, 131, 93, 116, 118, 124, 138, 155, 155, 102, 94, 129, 115, 68, 119, 114, 93, 133, 95, 102, 129, 98, 90, 124, 125, 84, 82, 111, 102, 153, 147, 103, 180, 151, 147];
    const f = arima(y, { order: [2, 0, 2], seasonal: { order: [1, 1, 0], period: 12 }, method: "ML" });
    // (1.52.0: the higher maximum, on the unit circle; R's likelihood there is the same: experiments/arima-starts/fix1494.R)
    expect(f.loglik).toBeCloseTo(-219.5306, 3);
    near(f.coef, [-1.198645, -0.89345, 1.402839, 1, -0.363575], 5e-3);
    // the maximum beside R's start
    const beside = arima(y, { order: [2, 0, 2], seasonal: { order: [1, 1, 0], period: 12 }, method: "ML", init: [0.2, 0.5, 0.1, -0.6, -0.2] });
    expect(beside.loglik).toBeCloseTo(-220.52, 2);
    near(beside.coef, [0.2078063, 0.4815572, 0.1113227, -0.5920632, -0.244819], 5e-3);
  });
  it("ML of a series whose differences are nearly all 0", () => {
    const runs: [number, number][] = [[3, 21], [2, 17], [3, 20], [4, 25], [3, 27], [2, 8], [3, 11], [2, 4], [1, 64]];
    const y = runs.flatMap(([v, n]) => new Array<number>(n).fill(v));
    const f = arima(y, { order: [2, 1, 0], method: "ML" });
    expect(f.loglik).toBeCloseTo(35.36, 2);
    f.coef.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-6));
    near([Math.sqrt(f.varCoef[0]![0]!), Math.sqrt(f.varCoef[1]![1]!)], [0.0712472, 0.071067], 1e-4);
  });
});

describe("smoothSpline: the criterion where the curve goes through nearly all points", () => {
  const x = [1.63, 1.79, 0.595, 0.309, 1.82, 0.466, 2.63, 1.09], y = [0.91, 0.88, 0.59, 0.89, 0.89, 0.7, 0.84, 0.83];
  // (the GCV of the penalised criterion, computed with 60 digits: experiments/spline-gcv)
  it.each([[1e-3, 0.013568073135], [1e-6, 0.000601513554223], [1e-9, 0.00065051226159], [1e-13, 0.000650572393931], [1e-18, 0.000650572399946]])("lambda %d", (lambda, gcv) => {
    const f = smoothSpline(x, y, { lambda });
    near([f.cvCrit], [gcv], 1e-10);
    near(predictSmoothSpline(f, f.x), f.y, 1e-12);
  });
  it("a lambda whose criterion leaves the range of the doubles is an error, not NaN", () => {
    for (const o of [{ lambda: 1e-300 }, { spar: -50 }]) expect(() => smoothSpline(x, y, o)).toThrow("too extreme");
    expect(smoothSpline(x, y, { lambda: 1e-100 }).cvCrit).toBeCloseTo(0.0006505724, 9);
  });
  it("its rounding is not chosen as the minimum", () => {
    const f = smoothSpline(x, y);
    expect(f.df).toBeCloseTo(6.9035, 3);
    near([f.cvCrit], [5.3215635e-4], 1e-6);
  });
});

describe('rqSummary, se: "rank": data on which the path of the test stopped', () => {
  // (the limits of R's quantreg 6.1; its -+1.797693e308 is an infinite limit)
  const limits = (f: string, d: Record<string, (number | string)[]>, tau: number) => rqSummary(rq(f, d, { tau }), { se: "rank" }).coefficients.map((c) => [c.lower, c.upper]);
  const same = (a: (number | undefined)[][], b: number[][]) => a.forEach((row, i) => row.forEach((v, j) => {
    const want = b[i]![j]!;
    if (Number.isFinite(want)) expect(Math.abs(v! - want)).toBeLessThan(1e-9 * Math.max(1, Math.abs(want)));
    else expect(v).toBe(want);
  }));
  it("a row that has just left the basis is not met again", () => {
    const d = { x1: [175, 286, 292, 311, 197, 160, 268, 234, 292, 328, 215, 247, 156, 233, 225, 124], x2: [0.62, 0.87, 1.04, 0.97, 0.56, 0.58, 0.84, 0.78, 1, 0.72, 0.72, 1.1, 0.57, 1.02, 62, 0.51], g: ["a", "a", "a", "a", "a", "_", "_", "_", "_", "_", "b", "b", "b", "b", "b", "b"], y: [5.42, 4.48, 3.59, 4.45, 4.51, 4.07, 5.03, 5.82, 3.95, 3.29, 6.91, 2.52, 8, 2.63, 5.06, 6.36] };
    same(limits("y ~ x1 + x2 + g", d, 0.5), [[4.20631031061163, 13.132952818851], [-0.0308953673983554, -0.000445306414938469], [-Infinity, Infinity], [-1.57972580179349, 1.01780616248305], [-2.87546247050829, 2.98239606913287]]);
  });
  it("a constant response", () => {
    const d = { x1: [58.1, 47.7, 46.5, 32.1, 33.6, 61.6, 52.1, 50.4], x2: [0.8, 0.78, 0.65, 0.83, 0.53, 0.57, 0.68, 0.88], y: new Array<number>(8).fill(2) };
    same(limits("y ~ x1 + x2", d, 0.75), [[2, Infinity], [-Infinity, 0], [-Infinity, 0]]);
  });
});

describe("minRootModulus: a last coefficient far below the others, at every ratio", () => {
  // (the smaller root of 1 + b z + a z^2 by the formula without cancellation)
  it.each([1e-4, 1e-6, 1e-8, 1e-10, 1.155146526245003e-12, -1.6793126881491918e-12, 1e-16])("%d", (a) => {
    for (const b of [-0.9923712415143249, -0.9999968998613427]) near([minRootModulus([b, a])], [2 / (-b + Math.sqrt(b * b - 4 * a))], 1e-12);
  });
});
