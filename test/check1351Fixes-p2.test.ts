// Regression tests of the fixes of 1.35.1 P2 (the areas not compared on random inputs before: special functions,
// linear algebra, optimization, multivariate; experiments/check1351-p2-log.md). The expected values are mpmath's at 80
// or more digits (experiments/fuzz1351-special-fns-mpmath.py) or the limits named in the doc comments.
import { describe, expect, it } from "vitest";
import { gamma, gammainc } from "../src/entries/special.js";
import { add, cbind, chol, diag, kappa, lu, matrix, rbind, subtract } from "../src/entries/linalg.js";
import { approx, grad, hessian, jacobian, nlminb, optim, optimHess, optimize, spline, splinefun, uniroot } from "../src/entries/numerics.js";
import { runif } from "../src/entries/distributions.js";
import { cancor, covWt, manova, manovaSummary, promax, varimax } from "../src/entries/multivariate.js";
import { setSeed, setWarningHandler } from "../src/index.js";

/** The warnings of a call (the handler put back afterwards) */
function warningsOf(f: () => unknown): string[] {
  const w: string[] = [];
  const previous = setWarningHandler((m) => w.push(m));
  try {
    f();
  } finally {
    setWarningHandler(previous);
  }
  return w;
}

const rel = (a: number, e: number): number => Math.abs(a - e) / Math.abs(e);

describe("1.35.1 P2: special functions", () => {
  it("gamma above x = 33 within 1e-15 relative (the exponent of Stirling's formula assembled in double-double)", () => {
    // 1.35.0 rounded -n + stirlerr(n) in double: 1.2e-14 and 2.3e-14 relative here
    expect(rel(gamma(163.20794236380607), 3.5447458684861797355e289)).toBeLessThan(1e-15);
    expect(rel(gamma(153.13359329011291), 2.566904179458206233e267)).toBeLessThan(1e-15);
    expect(rel(gamma(105.72024430148304), 2.9385252813235138176e167)).toBeLessThan(1e-15);
  });

  it("gammainc's log of the smaller tail without cancellation where the value overflows", () => {
    // lgamma(a) + log P lost 1.5e-14 relative (5.86e245 - 5.82e245)
    const r = gammainc(32.410286369784018, 1.0492760565193846e243);
    expect(rel(r.logLower, 3.6498814256927029373e243)).toBeLessThan(1e-15);
    expect(r.lower).toBe(Infinity);
  });

  it("gammainc at a = Infinity gives the limits (1.35.0: lower 0 for every x)", () => {
    expect(gammainc(373.8, Infinity)).toEqual({ lower: Infinity, upper: Infinity, logLower: Infinity, logUpper: Infinity });
    expect(gammainc(0.5, Infinity)).toEqual({ lower: 0, upper: Infinity, logLower: -Infinity, logUpper: Infinity });
    expect(gammainc(1, Infinity).lower).toBe(0);
    expect(gammainc(Infinity, Infinity)).toEqual({ lower: Infinity, upper: 0, logLower: Infinity, logUpper: -Infinity });
  });
});

describe("1.35.1 P2: linear algebra", () => {
  it("diag of a matrix with nrow or ncol is an error, as in R (1.35.0 ignored them)", () => {
    expect(() => diag([[1, 2], [3, 4]], { nrow: 2 })).toThrow("'nrow' or 'ncol' cannot be specified when 'x' is a matrix");
    expect(() => diag([[1, 2], [3, 4]], { ncol: 1 })).toThrow(RangeError);
    expect(diag([[1, 2], [3, 4]])).toEqual([1, 4]);
  });

  it("R's recycling warnings of the element-wise functions and of cbind/rbind", () => {
    const recycle = "longer object length is not a multiple of shorter object length";
    expect(warningsOf(() => add([1, 2, 3], [1, 2]))).toEqual([recycle]);
    expect(warningsOf(() => subtract([[1, 2, 3]], [1, 2]))).toEqual([recycle]);
    expect(warningsOf(() => add([1, 2, 3, 4], [1, 2]))).toEqual([]);
    expect(warningsOf(() => cbind([1, 2], [1, 2, 3]))).toEqual(["number of rows of result is not a multiple of vector length (arg 1)"]);
    expect(warningsOf(() => rbind([1, 2, 3], [1, 2]))).toEqual(["number of columns of result is not a multiple of vector length (arg 2)"]);
  });

  // NEW-linalg-5: R's warnings that 1.35.0 did not give, the conditions and texts from R's output on designed grids
  // (experiments/check1351-linalg-warn1.R and .txt)
  it("matrix warns as R where the data do not fill it evenly, and stops on a 0 dimension with the other left out", () => {
    const rows = (n: number, r: number) => `data length [${n}] is not a sub-multiple or multiple of the number of rows [${r}]`;
    const cols = (n: number, c: number) => `data length [${n}] is not a sub-multiple or multiple of the number of columns [${c}]`;
    expect(warningsOf(() => matrix([1, 2, 3], { nrow: 2 }))).toEqual([rows(3, 2)]);
    expect(warningsOf(() => matrix([1, 2], { ncol: 3 }))).toEqual([cols(2, 3)]);
    expect(warningsOf(() => matrix([1, 2, 3, 4], { nrow: 2, ncol: 3 }))).toEqual([cols(4, 3)]);
    expect(warningsOf(() => matrix([1, 2, 3, 4], { nrow: 1, ncol: 2 }))).toEqual(["data length differs from size of matrix: [4 != 1 x 2]"]);
    expect(warningsOf(() => matrix([1, 2, 3, 4, 5, 6], { nrow: 3, ncol: 3 }))).toEqual(["data length differs from size of matrix: [6 != 3 x 3]"]);
    expect(warningsOf(() => matrix([1, 2], { nrow: 2, ncol: 0 }))).toEqual(["non-empty data for zero-extent matrix"]);
    // even fills, one value, and no value never warn
    expect(warningsOf(() => matrix([1, 2], { nrow: 3, ncol: 2 }))).toEqual([]);
    expect(warningsOf(() => matrix([1, 2], { nrow: 2, ncol: 3 }))).toEqual([]);
    expect(warningsOf(() => matrix([7], { nrow: 0, ncol: 3 }))).toEqual([]);
    expect(warningsOf(() => matrix([], { nrow: 2, ncol: 2 }))).toEqual([]);
    // 1.35.0: [] for nrow 0 and an invalid array length for ncol 0
    expect(() => matrix([1, 2], { nrow: 0 })).toThrow("data is too long");
    expect(() => matrix([1, 2], { ncol: 0, byrow: true })).toThrow("data is too long");
    expect(matrix([], { nrow: 0 })).toEqual([]);
  });

  it("kappa's estimate warns for the norms it does not have, and a matrix that is not square takes the QR route", () => {
    const full = [[2, -1, 0.75], [1, 3, -0.5], [0.5, 0.25, 4]];
    expect(warningsOf(() => kappa(full, { norm: "2" }))).toEqual(["using 1-norm approximation for approximate 2-norm"]);
    expect(warningsOf(() => kappa(full, { norm: "m" as never, method: "direct", triangular: true }))).toEqual(['norm="m" not available here; using norm="1"']);
    expect(warningsOf(() => kappa(full, { norm: "i" as never }))).toEqual([]);
    expect(warningsOf(() => kappa(full, { norm: "F", exact: true }))).toEqual([]);
    // method "direct" on a square matrix without triangular throws without a warning, as R
    expect(warningsOf(() => expect(() => kappa(full, { norm: "F", method: "direct" })).toThrow("must be one of"))).toEqual([]);
    // R: 21.9134 (the QR route) for each method and triangular; 1.35.0 gave 24.21, 9, or threw
    const tall = [[1, 4], [2, 5], [3, 7]];
    const qrRoute = kappa(tall);
    expect(qrRoute).toBeCloseTo(21.9134, 4);
    expect(kappa(tall, { method: "direct" })).toBe(qrRoute);
    expect(kappa(tall, { method: "direct", triangular: true })).toBe(qrRoute);
    expect(warningsOf(() => expect(kappa(tall, { method: "direct", norm: "2" })).toBe(qrRoute))).toEqual(["using 1-norm approximation for approximate 2-norm"]);
    expect(kappa([[1, 3, 5], [2, 4, 7]], { method: "direct", norm: "I" })).toBeCloseTo(8.5473, 4);
  });

  it("chol with pivoting warns where the rank is below the order, lu at the first exact zero of U's diagonal", () => {
    const deficient = "the matrix is either rank-deficient or not positive definite";
    expect(warningsOf(() => chol([[1, 1, 1], [1, 1, 1], [1, 1, 1]], { pivot: true }))).toEqual([deficient]);
    expect(warningsOf(() => chol([[1, 2], [2, 1]], { pivot: true }))).toEqual([deficient]);
    expect(warningsOf(() => chol([[4, 2, 1], [2, 3, 0.5], [1, 0.5, 2]], { pivot: true }))).toEqual([]);
    expect(warningsOf(() => chol([[4, 2, 1], [2, 3, 0.5], [1, 0.5, 2]], { pivot: true, tol: 10 }))).toEqual([deficient]);
    const singular = (k: number) => `LAPACK routine 'dgetrf': matrix is exactly singular, U[i,i]=0, i=${k}`;
    expect(warningsOf(() => lu([[1, 2], [2, 4]]))).toEqual([singular(2)]);
    expect(warningsOf(() => lu([[0, 1], [0, 2], [0, 3]]))).toEqual([singular(1)]);
    expect(warningsOf(() => lu([[1, 2, 3], [2, 4, 5]]))).toEqual([singular(2)]);
    expect(warningsOf(() => lu([[1, 4], [2, 5], [3, 7]]))).toEqual([]);
  });
});

describe("1.35.1 P2b: numerics", () => {
  // the conditions and texts from R's output (experiments/fuzz1351-numerics-interp.R and .json)
  it("approx, spline and splinefun give R's warnings for tied x without ties and for the periodic spline's ends", () => {
    const collapsing = "collapsing to unique 'x' values";
    expect(warningsOf(() => approx([1, 2, 2, 3], [1, 2, 3, 4]))).toEqual([collapsing]);
    expect(warningsOf(() => approx([1, 2, 2, 3], [1, 2, 3, 4], { ties: "mean" }))).toEqual([]);
    // a tie of a pair with NaN does not count
    expect(warningsOf(() => approx([1, 2, 2, 3], [1, 2, NaN, 4]))).toEqual([]);
    expect(warningsOf(() => spline([1, 2, 2, 3], [1, 2, 3, 4]))).toEqual([collapsing]);
    expect(warningsOf(() => splinefun([1, 2, 2, 3], [1, 2, 3, 4]))).toEqual([collapsing]);
    expect(warningsOf(() => spline([1, 2, 3], [1, 2, 3], { method: "periodic" }))).toEqual(["spline: first and last y values differ - using y[1] for both"]);
    expect(warningsOf(() => splinefun([3, 2, 1], [1, 2, 3], { method: "periodic" }))).toEqual(["spline: first and last y values differ - using y[1L] for both"]);
    expect(warningsOf(() => spline([1, 2, 3], [1, 2, 1], { method: "periodic" }))).toEqual([]);
  });

  it("optimize and uniroot warn as R where f is not finite (experiments/check1351-numerics-nanwarn1.R)", () => {
    const nan = "NA/NaN replaced by maximum positive value";
    const inf = "Inf replaced by maximum positive value";
    const minusInf = "-Inf replaced by maximally negative value";
    expect(warningsOf(() => optimize((x) => (x > 1 ? NaN : (x - 0.5) * (x - 0.5)), 0, 2))).toEqual([nan]);
    expect(warningsOf(() => optimize((x) => (x > 1 ? Infinity : (x - 0.5) * (x - 0.5)), 0, 2))).toEqual([inf]);
    expect(warningsOf(() => optimize((x) => (x > 1 ? -Infinity : (x - 0.5) * (x - 0.5)), 0, 2))).toEqual([minusInf]);
    // with maximum, of -f
    expect(warningsOf(() => optimize((x) => (x > 1 ? -Infinity : -(x - 0.5) * (x - 0.5)), 0, 2, { maximum: true }))).toEqual([inf]);
    expect(warningsOf(() => optimize((x) => (x - 0.5) * (x - 0.5), 0, 2))).toEqual([]);
    expect(uniroot((x) => (x > 1 ? Infinity : x - 0.5), 0, 2).warnings).toEqual([inf]);
    expect(uniroot((x) => (x > 0.6 ? NaN : x - 0.5), 0, 2, { fUpper: 1 }).warnings).toEqual([nan]);
    expect(uniroot((x) => (x > 0.6 ? NaN : x - 0.5), 0, 2, { fUpper: 1, maxiter: 2 }).warnings).toEqual([nan, "_NOT_ converged in 2 iterations"]);
  });
});

describe("1.35.1 P2d: numerical derivatives", () => {
  it("grad of one coordinate keeps every central difference (numDeriv's show.details, check1351-p2d-deriv-zero1.R)", () => {
    // R: grad(function(x) 1e-25 * x[1], 0, method.args = list(eps = 1e-4, d = 0, zero.tol = 2, r = 4)) = 1e-25, and
    // 1.317 x^3 at 0 with eps 1e-10 exactly 0 (the first differences c h^2 cancel in the extrapolation)
    expect(grad((x) => 1e-25 * x[0]!, [0], { eps: 1e-4, d: 0, zeroTol: 2, r: 4 })).toEqual([1e-25]);
    expect(grad((x) => 1.317 * x[0]! * x[0]! * x[0]!, [0], { eps: 1e-10, d: 0, zeroTol: 2, r: 10 })).toEqual([0]);
  });
  it("d or eps 0 is no error while every step is nonzero; zeroTol may be 0 or negative (fuzz1351-numerics-deriv)", () => {
    const f = (x: number[]): number => x[0]! * x[0]! * x[0]! + x[0]! * x[1]!;
    // d = 0 with every coordinate below zeroTol: the step eps (numDeriv's value); a step of 0 is still an error
    expect(grad(f, [0.5, -1], { d: 0, zeroTol: 2 })).toEqual(grad(f, [0.5, -1], { d: 1e-300, zeroTol: 2 }));
    expect(() => grad(f, [0.5, -1], { d: 0 })).toThrow(/'d' must be a finite nonzero number/);
    expect(hessian(f, [0.5, -1], { eps: 0 })).toEqual(hessian(f, [0.5, -1]));
    expect(() => jacobian((x) => [f(x)], [0, 1], { eps: 0 })).toThrow(/the step for x\[0\] is 0/);
    // a negative zeroTol gives no coordinate the step eps, as 0 does
    expect(grad(f, [0.5, -1], { zeroTol: -1 })).toEqual(grad(f, [0.5, -1], { zeroTol: 0 }));
    expect(() => grad(f, [0, -1], { zeroTol: -1 })).toThrow(/the step for x\[0\] is 0/);
  });
});

describe("1.35.1 P2d: optim", () => {
  const sq = (x: number[]): number => x[0]! * x[0]! + x[1]! * x[1]!;
  it("L-BFGS-B's failed line search is \"ERROR: ABNORMAL_TERMINATION_IN_LNSRCH\" (R, check1351-p2d-optim-fix1.R)", () => {
    // R: par (-0.49958209100034329, 0.50041790899965677), counts 50 50, convergence 52
    const r = optim([1, 2], sq, { gr: () => [1, 1], method: "L-BFGS-B" });
    expect(r.message).toBe("ERROR: ABNORMAL_TERMINATION_IN_LNSRCH");
    expect(r.convergence).toBe(52);
    expect(r.counts).toEqual([50, 50]);
    expect(r.par[0]).toBeCloseTo(-0.49958209100034329, 12);
  });
  it("Brent keeps optimize's warnings where fn / fnscale is not finite (R, check1351-p2d-optim-fix1.R)", () => {
    const r = optim([0.3], (x) => (x[0]! - 0.2) * (x[0]! - 0.2) + 1, { method: "Brent", lower: 0, upper: 1, control: { fnscale: 0 } });
    expect(r.warnings).toEqual(["Inf replaced by maximum positive value"]);
    expect(r.par[0]).toBe(0.99999997140272601);
    const m = optim([0.3], (x) => (x[0]! > 0.5 ? Infinity : x[0]!), { method: "Brent", lower: 0, upper: 1, control: { fnscale: -1 } });
    expect(m.warnings).toEqual(["-Inf replaced by maximally negative value"]);
    expect(m.par[0]).toBe(0.61803401298263894);
  });
});

describe("1.35.1 P2e: nlminb's control ranges (NEW-num-13)", () => {
  const f = (x: number[]): number => (x[0]! - 1) * (x[0]! - 1) + (x[1]! - 2) * (x[1]! - 2) + 3;
  const refused = (k: string, v: number): string => nlminb([0.5, 0.5], f, { control: { [k]: v } }).message;
  it("refuses R's out-of-range values with R's message and the start (experiments/check1351-p2e-nlminb-ctl1..3)", () => {
    // R: par as given (not moved into the bounds), objective 0, convergence 1, iterations 0, evaluations 0 0
    expect(nlminb([5, 5], f, { lower: 0, upper: 3, control: { diffG: 2 } })).toEqual({
      par: [5, 5], objective: 0, convergence: 1, iterations: 0, evaluations: [0, 0],
      message: "'control' component 'diff.g' = 2, is out of range", warnings: [],
    });
    // the bounds R accepts, each side
    const sides: [string, string, number, number][] = [
      ["diffG", "diff.g", 2.2204460492503131e-16, 2.2204460492503128e-16], ["diffG", "diff.g", 1, 1 + 2 ** -52],
      ["relTol", "rel.tol", 2.2204460492503131e-16, 2.2204460492503128e-16], ["relTol", "rel.tol", 0.1, 0.10000000000000002],
      ["scaleInit", "scale.init", -10, -10.000000000000002], ["xTol", "x.tol", 0, -1], ["xTol", "x.tol", 1, 1.5],
      ["xfTol", "xf.tol", 1, 1 + 2 ** -52], ["singTol", "sing.tol", 0, -1], ["stepMin", "step.min", 1e-300, 0],
      ["stepMax", "step.max", 1.7976931348623157e308, Infinity], ["absTol", "abs.tol", 1e300, Infinity],
    ];
    for (const [k, r, ok, bad] of sides) {
      expect(refused(k, ok), `${k} ${ok}`).not.toMatch(/out of range/);
      expect(refused(k, bad), `${k} ${bad}`).toMatch(new RegExp(`^'control' component '${r.replace(".", "\\.")}' = `));
    }
    // the value as C's %g (R's messages)
    expect(refused("diffG", 1.123456789)).toBe("'control' component 'diff.g' = 1.12346, is out of range");
    expect(refused("xTol", -1.4999999999999999e-7)).toBe("'control' component 'x.tol' = -1.5e-07, is out of range");
    expect(refused("diffG", 123456790)).toBe("'control' component 'diff.g' = 1.23457e+08, is out of range");
    expect(refused("xTol", -100000)).toBe("'control' component 'x.tol' = -100000, is out of range");
    expect(refused("diffG", 1 + 2 ** -52)).toBe("'control' component 'diff.g' = 1, is out of range");
    expect(refused("stepMin", -Infinity)).toBe("'control' component 'step.min' = -Inf, is out of range");
    expect(refused("relTol", NaN)).toBe("'control' component 'rel.tol' = NaN, is out of range");
  });
  it("evaluates the objective once at the start, with R's warning where it is NaN (check1351-p2e-nlminb-ctl4)", () => {
    let calls = 0;
    const g = (x: number[]): number => { calls++; return x[0]! > 3 ? NaN : x[0]! * x[0]! + x[1]! * x[1]!; };
    expect(nlminb([5, 1], g, { upper: 3, control: { diffG: 2 } }).warnings).toEqual(["NA/NaN function evaluation"]);
    expect(calls).toBe(1);
    expect(nlminb([1, 1], g, { control: { diffG: 2 } }).warnings).toEqual([]);
  });
  it("converges on an objective of size 1e300 as at size 1 (fuzz1351-numerics-nlm#1922: R converged, rStats.js ran to the evaluation limit)", () => {
    const a = [0.515, 1.212, 1.199], c = [-0.626, -0.291, -0.187];
    for (const s of [1, 1e300]) {
      const q = (x: number[]): number => { let t = 0; for (let i = 0; i < 3; i++) { const d = x[i]! - c[i]!; t = t + a[i]! * d * d * d * d + 0.1 * d * d; } return s * t; };
      const g = (x: number[]): number[] => x.map((v, i) => { const d = v - c[i]!; return s * (4 * a[i]! * d * d * d + 0.2 * d); });
      const r = nlminb([0.753, 0.753, 0.753], q, { gradient: g, scale: 0.5, control: { evalMax: 300, xTol: 0.001 } });
      expect(r.convergence).toBe(0);
      r.par.forEach((v, i) => expect(Math.abs(v - c[i]!)).toBeLessThan(1e-5));
    }
  });
  it("names one in R's order, before an NA start or lower > upper", () => {
    expect(nlminb([0.5, 0.5], f, { control: { xTol: -1, diffG: 2, singTol: -1 } }).message).toBe("'control' component 'diff.g' = 2, is out of range");
    expect(nlminb([0.5, 0.5], f, { control: { absTol: -1, scaleInit: Infinity, stepMax: -1 } }).message).toBe("'control' component 'scale.init' = Inf, is out of range");
    expect(nlminb([0.5, 0.5], f, { control: { absTol: -1, relTol: -1, xTol: -1, xfTol: -1, stepMin: -1 } }).message).toBe("'control' component 'step.min' = -1, is out of range");
    const na = nlminb([NaN, 0.5], f, { control: { diffG: 2 } });
    expect(na.par[0]).toBeNaN();
    expect(na.convergence).toBe(1);
    expect(nlminb([0.5, 0.5], f, { lower: 2, upper: 1, control: { diffG: 2 } }).par).toEqual([0.5, 0.5]);
  });
});

describe("1.35.1 P2e: optim and optimHess", () => {
  it("optimHess forms its points as R (experiments/check1351-p2e-optimhess2: R's bits)", () => {
    const fn = (x: number[]): number => x[0]! * x[0]! + 3 * x[0]! * x[1]! + x[1]! * x[1]! * x[1]! * x[1]!;
    const gr = (x: number[]): number[] => [2 * x[0]! + 3 * x[1]!, 3 * x[0]! + 4 * (x[1]! * x[1]! * x[1]!)];
    expect(optimHess([1, 2], fn, gr, { parscale: [2, 3], fnscale: 5 }).flat()).toEqual([1.9999999999997797, 2.9999999999998543, 2.9999999999998543, 48.000004000009845]);
    // a coordinate near 1e8 with parscale 2.92: R's 0.3947 (the former centre +- step gave -287.9)
    const a = [1.792, 0.782, 0.624, 1.169], c = [0.923, -0.106, 0.896, -0.314], s = 9.5367431640625e-07, sh = 1e8;
    const q = (x: number[]): number => {
      let t = 0;
      for (let i = 0; i < 4; i++) {
        const d = x[i]! - sh - c[i]!;
        t = t + a[i]! * d * d * d * d + 0.1 * d * d;
      }
      return s * t;
    };
    const h = optimHess([100000002.03, 100000001.42299999, 100000001.083, 100000171.45411], q, undefined, { fnscale: 2, parscale: [2.78, 2.252, 1.767, 2.92], ndeps: [1e-5, 1e-5, 1e-5, 1e-5] }).flat();
    expect(h).toEqual([-0.00010223636485756837, -1.1985080072112807e-05, 0, 0, -1.1985080072112807e-05, -0.00012620652500179398, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.39469188952153506]);
  });
  it("SANN takes gr as its candidate generator (R, experiments/check1351-p2e-sann-gr1)", () => {
    const f = (x: number[]): number => (x[0]! - 3) * (x[0]! - 3) + (x[1]! - 3) * (x[1]! - 3);
    const at: string[] = [];
    let k = 0;
    setSeed(2);
    const r = optim([0, 0], (x) => { at.push(x.join(",")); return f(x); }, {
      gr: (x) => { k++; return x.map((v) => (k % 2 === 0 ? v - 2 : v + 1)); }, method: "SANN",
      control: { maxit: 8, parscale: [2, 4], fnscale: 2, temp: 5, tmax: 3 },
    });
    // R: fn at these points, par (3, 3), counts 8 NA, and four uniform deviates drawn (the uphill candidates)
    expect(at.join(" ")).toBe("0,0 1,1 -1,-1 2,2 0,0 3,3 1,1 4,4");
    expect(r.par).toEqual([3, 3]);
    expect(r.counts[0]).toBe(8);
    expect(runif(1)[0]).toBeCloseTo(0.9438393, 7);
  });
});

describe("1.35.1 P2e: multivariate", () => {
  it("covWt stops on values that are not finite and forms cor as R's cov.wt (experiments/check1351-p2e-covwt1)", () => {
    expect(() => covWt([[1, NaN], [2, 3]])).toThrow("'x' must contain finite values only");
    expect(() => covWt([[1, Infinity], [2, 3]])).toThrow("'x' must contain finite values only");
    const x = [[1.1, 0.3, 5], [2.3, 0.9, 5], [3.7, 2.2, 5], [4.2, 1.7, 5]];
    // R: 1.0000000000000002 on the first diagonal entry, NaN for the constant column, the two orders of the products
    const cor = covWt(x, { cor: true }).cor!;
    expect(cor[0]![0]).toBe(1.0000000000000002);
    expect(cor[0]![1]).toBe(0.92308778840544936);
    expect(cor[1]![0]).toBe(0.92308778840544947);
    expect(cor[2]![2]).toBeNaN();
    expect(covWt([[1e300, 2e300], [3e300, 5e300]], { cor: true }).cor!.flat().every(Number.isNaN)).toBe(true);
  });
  it("covWt centres a constant column at its value (R's long-double column sums; 15 rows at 7.8e294)", () => {
    const v = 7.8382492065429683e294;
    const r = covWt(Array.from({ length: 15 }, (_, i) => [v, (i + 1) * 1e293]), { method: "ML" });
    expect((r.center as number[])[0]).toBe(v);
    expect(r.cov[0]![1]).toBe(0);
  });
  it("varimax and promax stop on loadings that are not finite and are scale-equivariant", () => {
    expect(() => varimax([[1, NaN], [0.2, 0.3]])).toThrow("infinite or missing values in 'x'");
    expect(() => promax([[1, 0.5], [Infinity, 0.3]])).toThrow("infinite or missing values in 'x'");
    const L = [[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]];
    for (const s of [2 ** -1000, 2 ** 990]) {
      const a = varimax(L), b = varimax(L.map((r) => r.map((v) => v * s)));
      expect(b.rotmat).toEqual(a.rotmat);
      expect(b.loadings.flat().map((v) => v / s)).toEqual(a.loadings.flat());
      const p = promax(L), q = promax(L.map((r) => r.map((v) => v * s)));
      expect(q.rotmat).toEqual(p.rotmat);
      expect(q.loadings.flat().map((v) => v / s)).toEqual(p.loadings.flat());
    }
  });
  it("cancor of nearly collinear columns returns R's values (fuzz1351-multivariate-basic#804: rStats.js stopped)", () => {
    const x = [[1.9073486328125e-06, 1.1444091796875e-05], [3.814697265625e-06, 9.5367431640625e-06], [0.00038005828857421873, 0.00038959503173828123]];
    const y = [[4.683, -1.508], [2.624, -6.916], [2.485, 2.399]];
    const r = cancor(x, y, { xcenter: [1, 2], ycenter: [1, 2] });
    // R: cor 0.99999999999999978, 0.4553078757859062; xcoef [[-2701.96..., 5940.33...], [1350.63..., -2970.10...]]
    expect(Math.abs(r.cor[0]! - 0.99999999999999978)).toBeLessThan(1e-12);
    expect(Math.abs(r.cor[1]! - 0.4553078757859062)).toBeLessThan(1e-11);
    expect(Math.abs(Math.abs(r.xcoef.values[0]![1]!) - 5940.3345530353636)).toBeLessThan(1e-8);
  });
  it("manova finds the residuals of a response that the terms determine rank-deficient, as R (check1351-p2e-manova-rank1)", () => {
    const g = ["a", "a", "b", "b", "b", "a", "b", "a"], y2 = [3.1, 5.2, 4.4, 6.9, 2.5, 4.8, 5.5, 3.3], noise = [1, -1, 2, -2, 0, 1, -1, 0];
    const fit = (e: number, off: number) => manova("cbind(y1, y2) ~ g", { g, y2, y1: g.map((v, i) => off + (v === "a" ? 10.264 : 13.264) + e * noise[i]!) });
    // R: "residuals have rank 1 < 2" up to a noise of 1e-8, values from 1e-6 (offsets 0 to 1e6)
    for (const off of [0, 1e4]) {
      expect(() => fit(0, off)).toThrow("residuals have rank 1 < 2");
      expect(() => fit(1e-8, off)).toThrow("residuals have rank 1 < 2");
      expect(manovaSummary(fit(1e-6, off)).Pillai.values[0]![1]).toBeCloseTo(1, 6);
    }
  });
});
