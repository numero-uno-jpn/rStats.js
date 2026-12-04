// Regression tests of the fixes of 1.35.1 P2 (the areas not compared on random inputs before: special functions,
// linear algebra, optimization, multivariate; experiments/check1351-p2-log.md). The expected values are mpmath's at 80
// or more digits (experiments/fuzz1351-special-fns-mpmath.py) or the limits named in the doc comments.
import { describe, expect, it } from "vitest";
import { gamma, gammainc } from "../src/entries/special.js";
import { add, cbind, chol, diag, kappa, lu, matrix, rbind, subtract } from "../src/entries/linalg.js";
import { approx, grad, hessian, jacobian, optim, optimize, spline, splinefun, uniroot } from "../src/entries/numerics.js";
import { setWarningHandler } from "../src/index.js";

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
