// The cases of linear algebra and of numerical methods (src/rcode/linalg.ts).
//
// Written for rStats.js.

import type { AreaCase } from "./area.js";
import { ref } from "./area.js";

const A = [[4, 1, 2], [1, 3, 0.5], [2, 0.5, 5]];
const G = [[2, -1, 0.5], [0.3, 1.7, 2.2], [-1.1, 0.4, 3.1]];
const W = [[1, 2], [3, 4.5], [5, 7.3], [2, -1]];
const U = [[2, 1, 0.5], [0, 3, 1.2], [0, 0, 1.5]];
const b = [1, -2, 3.5];
type M = number[][];
type Case = Partial<AreaCase>;

/** Matrices of R by rows, as those of rStats.js; vectors as they are */
const PLAIN: Pick<AreaCase, "r" | "js"> = { r: "function(x) if (is.null(dim(x))) as.vector(x) else as.vector(t(x))", js: (r: unknown) => r };
/** Vectors up to their signs */
const parts = (r: string, js: (r: never) => unknown): Case => ({ r: `function(x) { v <- function(m) as.vector(t(as.matrix(m))); ${r} }`, js });
const it = (fn: string, id: string, args: unknown[], more: Case = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...PLAIN, ...more });
const abs = (m: M): number[][] => m.map((r) => Array.from(r, Math.abs));

const EIGEN = parts("c(x$values, abs(v(x$vectors)))", (r: { values: number[]; vectors: M }) => [r.values, abs(r.vectors)]);
const SVD = parts("c(x$d, abs(v(x$u)), abs(v(x$v)))", (r: { d: number[]; u: M; v: M }) => [r.d, abs(r.u), abs(r.v)]);
const PCA = parts("c(x$sdev, abs(v(x$rotation)), abs(v(x$x)))", (r: { sdev: number[]; rotation: M; x: M }) => [r.sdev, abs(r.rotation), abs(r.x)]);
const QR = parts("c(v(x$qr), x$rank, x$qraux, x$pivot - 1)", (r: { qr: M; rank: number; qraux: number[]; pivot: number[] }) => [r.qr, r.rank, r.qraux, r.pivot]);
const made = { q: { fn: "qr", args: [W] } };
const onQr = (fn: string, id: string, args: unknown[] = []): AreaCase => it(fn, id, [ref("q"), ...args], { made });
const z = [1, 2, -1, 0.5];

export const linalgCases: AreaCase[] = [
  ...["add", "subtract", "multiply", "divide"].flatMap((fn) => [
    it(fn, "matrices", [A, G]), it(fn, "number", [A, 2.5]), it(fn, "vectors", [[1, 2, 3], [4, 5, 6.5]]), it(fn, "first", [3, [4, 5, 6.5]]),
    it(fn, "ref", [ref("m"), ref("w")], { values: { m: A, w: G } }),
  ]),
  it("matMul", "matrices", [A, G]), it("matMul", "vector", [A, b]), it("matMul", "vectors", [b, [1, 2, 3]]), it("matMul", "left", [b, A]),
  it("backsolve", "plain", [U, b]), it("backsolve", "matrix", [U, G]), it("backsolve", "options", [U, b, { k: 2, upperTri: true, transpose: true }]),
  it("forwardsolve", "plain", [A, b]), it("forwardsolve", "options", [A, b, { k: 2, upperTri: false, transpose: true }]), it("forwardsolve", "upper", [U, b, { upperTri: true }]),
  it("cbind", "vectors", [[1, 2], [3, 4.5]]), it("cbind", "matrix", [[1, 2, 3], A, [7, 8, 9]]), it("cbind", "ref", [ref("m"), b], { values: { m: A } }),
  it("cbind", "frames", [{ a: [1, 2] }, { b: [4, 3], c: [0.5, 1] }], { r: "function(x) unlist(x)", js: (r: Record<string, number[]>) => Object.values(r) }),
  it("rbind", "vectors", [[1, 2], [3, 4.5]]), it("rbind", "matrix", [b, A]),
  it("rbind", "frames", [{ a: [1, 2], b: [3, 5] }, { a: [4], b: [0.5] }], { r: "function(x) unlist(x)", js: (r: Record<string, number[]>) => Object.values(r) }),
  it("chol", "plain", [A]),
  it("chol", "pivot", [A, { pivot: true, tol: 1e-12 }], parts('c(v(x), attr(x, "pivot") - 1, attr(x, "rank"))', (r: { r: M; pivot: number[]; rank: number }) => [r.r, r.pivot, r.rank])),
  it("chol", "no-pivot", [A, { pivot: false }]),
  it("chol2inv", "plain", [U]), it("chol2inv", "size", [U, { size: 2 }]),
  it("crossprod", "plain", [W]), it("crossprod", "two", [A, G]), it("crossprod", "vector", [A, b]), it("crossprod", "vectors", [b]),
  it("tcrossprod", "plain", [W]), it("tcrossprod", "two", [A, G]), it("tcrossprod", "vectors", [b]),
  it("det", "plain", [G]),
  ...[undefined, true, false].map((logarithm) => it("determinant", String(logarithm), logarithm === undefined ? [G] : [G, { logarithm }], { r: "function(x) c(x$modulus, x$sign)", js: (r: { modulus: number; sign: number }) => [r.modulus, r.sign] })),
  it("diag", "matrix", [A]), it("diag", "vector", [b]), it("diag", "number", [3]), it("diag", "one", [[3]]), it("diag", "size", [2.5, { nrow: 2, ncol: 3 }]), it("diag", "rectangle", [[1, 2], { nrow: 2, ncol: 3 }]),
  it("eigen", "symmetric", [A], EIGEN), it("eigen", "given", [A, { symmetric: true }], EIGEN), it("eigen", "values", [A, { onlyValues: true }], { r: "function(x) x$values", js: (r: { values: number[] }) => r.values }),
  it("eigen", "general", [G, { symmetric: false }], { r: "function(x) c(Mod(x$values))", js: (r: { values: number[]; valuesIm?: number[] }) => r.values.map((v, i) => Math.hypot(v, r.valuesIm?.[i] ?? 0)) }),
  it("expm", "plain", [G]), ...["Higham08.b", "Higham08"].map((method) => it("expm", method, [G, { method }])),
  ...["Taylor", "Pade", "PadeO", "TaylorO"].map((method) => it("expm", method, [G, { method, order: 9 }])),
  it("ginv", "plain", [W]), it("ginv", "tol", [W, { tol: 0.5 }]),
  it("kappa", "plain", [A]), it("kappa", "exact", [A, { exact: true }]), it("kappa", "exact-1", [A, { exact: true, norm: "1", invZ: [[0.3, 0, 0], [0, 0.4, 0], [0, 0, 0.2]] }]),
  it("kappa", "direct", [A, { method: "direct", norm: "I" }]), it("kappa", "triangular", [U, { triangular: true, uplo: "U" }]), it("kappa", "infinity", [A, { exact: false, norm: "I", method: "qr" }]),
  it("kronecker", "plain", [W, [[1, 2], [0, 3]]]), it("kronecker", "number", [A, 2]),
  it("lu", "plain", [G], parts("e <- Matrix::expand(x); c(v(e$P), v(e$L), v(e$U))", (r: { P: M; L: M; U: M }) => [r.P, r.L, r.U])),
  it("matrix", "plain", [[1, 2, 3, 4, 5, 6], { nrow: 2 }]), it("matrix", "columns", [[1, 2, 3, 4, 5, 6], { ncol: 2, byrow: true }]), it("matrix", "number", [0, { nrow: 2, ncol: 3 }]), it("matrix", "vector", [[1, 2, 3]]),
  it("norm", "plain", [G]), ...["1", "2", "O", "I", "F", "E", "M", "m"].map((type) => it("norm", type === "m" ? "small-m" : type, [G, { type }])),
  it("outer", "plain", [b, [1, 2]]), ...["*", "+", "-", "/", "^"].map((fun, i) => it("outer", `sign${i}`, [[1, 2, 3], [1, 2.5], fun])), it("outer", "option", [b, [1, 2], { fun: "-" }]),
  it("outer", "function", [b, [1, 2], (x: number, y: number) => x * y + y], { codeArgs: [b, [1, 2], ref("function(x, y) x * y + y")] }),
  it("prcomp", "plain", [W], PCA), it("prcomp", "options", [W, { center: true, scale: true, rank: 1 }], PCA), it("prcomp", "values", [W, { center: [1, 2], scale: [2, 3], tol: 0.1 }], PCA), it("prcomp", "none", [W, { center: false, scale: false }], PCA),
  it("qr", "plain", [W], QR), it("qr", "tol", [W, { tol: 1e-4 }], QR), it("qr", "lapack", [G, { lapack: true }], QR), it("qr", "linpack", [G, { lapack: false }], QR),
  onQr("qrCoef", "plain", [z]), onQr("qrCoef", "matrix", [[[1, 0], [0, 1], [2, 1], [1, 1]]]),
  onQr("qrFitted", "plain", [z]), onQr("qrFitted", "k", [z, { k: 1 }]), onQr("qrResid", "plain", [z]), onQr("qrQty", "plain", [z]), onQr("qrQy", "plain", [z]),
  onQr("qrQ", "plain"), onQr("qrQ", "complete", [{ complete: true }]), onQr("qrQ", "dvec", [{ complete: false, dvec: [2, 3] }]), onQr("qrR", "plain"), onQr("qrR", "complete", [{ complete: true }]),
  onQr("qrX", "plain"), onQr("qrX", "ncol", [{ ncol: 1 }]), onQr("qrX", "complete", [{ complete: true, ncol: 4 }]),
  it("qrSolve", "vector", [A, b]), it("qrSolve", "inverse", [A]), it("qrSolve", "tol", [W, z, { tol: 1e-10 }]),
  it("rcond", "plain", [A]), it("rcond", "norm", [A, { norm: "I" }]), it("rcond", "triangular", [U, { triangular: true, uplo: "U", norm: "1" }]),
  it("schur", "plain", [A], { r: "function(x) sort(abs(diag(x$T)))", js: (r: { T: M }) => r.T.map((v, i) => Math.abs(v[i]!)).sort((p, q) => p - q) }),
  it("seq", "one", [4]), it("seq", "two", [2, 6]), it("seq", "by", [1, 2, { by: 0.3 }]), it("seq", "length", [0, 1, { lengthOut: 4 }]),
  it("solve", "vector", [A, b]), it("solve", "inverse", [A]), it("solve", "matrix", [A, G]), it("solve", "tol", [A, b, { tol: 1e-14 }]), it("solve", "inverse-tol", [A, undefined, { tol: 1e-14 }]),
  it("svd", "plain", [W], SVD), it("svd", "sizes", [W, { nu: 1, nv: 2 }], SVD),
  it("t", "plain", [W]), it("t", "vector", [b]),
];

const XS = [1, 2, 3.5, 4, 6];
const YS = [2, 4, 1, 3.3, 5];
const UP = [1, 2, 2.5, 4, 7];
const TX = [1, 2, 2, 3, 5];
const XY = { r: "function(x) c(x$x, x$y)", js: (r: { x: number[]; y: number[] }) => [r.x, r.y] };
const FUN = { r: "function(f) c(f(c(0.5, 1.3, 2.2, 5)), f(c(1.3, 2.2), deriv = 1))", js: (f: (x: number[], deriv?: number) => number[]) => [f([0.5, 1.3, 2.2, 5]), f([1.3, 2.2], 1)] };
/** Functions of two variables: Rosenbrock's and its gradient, a quadratic and its */
const rosen = ([x, y]: number[]): number => 100 * (y! - x! * x!) ** 2 + (1 - x!) ** 2;
const rosenGrad = ([x, y]: number[]): number[] => [-400 * x! * (y! - x! * x!) - 2 * (1 - x!), 200 * (y! - x! * x!)];
const rosenHess = ([x, y]: number[]): M => [[1200 * x! * x! - 400 * y! + 2, -400 * x!], [-400 * x!, 200]];
const R = ref("function(p) 100 * (p[2] - p[1]^2)^2 + (1 - p[1])^2");
const RG = ref("function(p) c(-400 * p[1] * (p[2] - p[1]^2) - 2 * (1 - p[1]), 200 * (p[2] - p[1]^2))");
const RH = ref("function(p) matrix(c(1200 * p[1]^2 - 400 * p[2] + 2, -400 * p[1], -400 * p[1], 200), 2)");
const START = [-1.2, 1];
const optimum = { r: "function(x) c(x$par, x$value)", js: (r: { par: number[]; value: number }) => [r.par, r.value], tolerance: 1e-6, absolute: 1e-9 };
const optim = (id: string, js: Record<string, unknown>, more: Case = {}, r: Record<string, unknown> = {}): AreaCase =>
  ({ id: `optim-${id}`, fn: "optim", args: [START, rosen, js], codeArgs: [START, R, { ...js, ...r }], ...optimum, ...more });
const f1 = (x: number): number => Math.exp(-x) * x - 0.2;
const F1 = ref("function(x) exp(-x) * x - 0.2");
const DERIV = { ...PLAIN, tolerance: 1e-7 };
const curve = (p: number[]): number => Math.sin(p[0]!) * p[1]! + p[1]! ** 3;
const CURVE = ref("function(p) sin(p[1]) * p[2] + p[2]^3");
const field = (p: number[]): number[] => [p[0]! ** 2 * p[1]!, Math.exp(p[1]!)];
const FIELD = ref("function(p) c(p[1]^2 * p[2], exp(p[2]))");
const derivatives = (fn: string, js: unknown, r: unknown): AreaCase[] => [undefined, { method: "Richardson", eps: 1e-3, d: 0.01, zeroTol: 1e-5, r: 5 }, ...(fn === "hessian" ? [] : [{ method: "simple", eps: 1e-5 }])]
  .map((o, i) => ({ id: `${fn}-${i}`, fn, args: [js, [0.7, 1.4], ...(o === undefined ? [] : [o])], codeArgs: [r, [0.7, 1.4], ...(o === undefined ? [] : [o])], ...DERIV }));
const area = { r: "function(x) c(x$value, x$abs.error)", js: (r: { value: number; absError: number }) => [r.value, r.absError] };
const root = { r: "function(x) c(x$root, x$f.root)", js: (r: { root: number; fRoot: number }) => [r.root, r.fRoot], absolute: 1e-10 };
const constrained = (id: string, js: Record<string, unknown>, r = js): AreaCase =>
  ({ id: `constrOptim-${id}`, fn: "constrOptim", args: [[0.5, 0], rosen, [[-1, 0], [1, -1]], [-0.9, 0.1], js], codeArgs: [[0.5, 0], R, [[-1, 0], [1, -1]], [-0.9, 0.1], r], ...optimum });
const nlminb = (id: string, js: Record<string, unknown>, r = js): AreaCase =>
  ({ id: `nlminb-${id}`, fn: "nlminb", args: [START, rosen, js], codeArgs: [START, R, r], ...optimum, r: "function(x) c(x$par, x$objective)", js: (v: { par: number[]; objective: number }) => [v.par, v.objective] });
const nlm = (id: string, o?: Record<string, unknown>): AreaCase =>
  ({ id: `nlm-${id}`, fn: "nlm", args: [rosen, START, ...(o === undefined ? [] : [o])], codeArgs: [R, START, ...(o === undefined ? [] : [o])], ...optimum, r: "function(x) c(x$estimate, x$minimum)", js: (v: { estimate: number[]; minimum: number }) => [v.estimate, v.minimum] });
const decay = (_t: number, y: number[], p: number[]): number[] => [-(p[0] ?? 0.5) * y[0]!, y[0]!];

export const numericsCases: AreaCase[] = [
  it("approx", "plain", [XS, YS], XY),
  it("approx", "xout", [XS, YS, { xout: [0, 1.5, 3, 9], rule: 2 }], XY), it("approx", "ends", [XS, YS, { xout: [0, 1.5, 9], yleft: -1, yright: 7 }], XY),
  it("approx", "constant", [XS, YS, { method: "constant", f: 0.3, n: 7, rule: [1, 2] }], XY),
  ...["mean", "min", "max", "ordered"].map((ties) => it("approx", ties, [TX, YS, { ties, xout: [1.5, 2, 2.4], method: "linear" }], XY)),
  it("barylag", "plain", [XS, YS, [1.2, 3, 5]]),
  ...["fmm", "natural", "periodic", "hyman"].map((method) => it("spline", method, [XS, method === "periodic" ? [2, 4, 1, 3, 2] : UP, { method, n: 9 }], XY)),
  it("spline", "plain", [XS, YS], XY), it("spline", "ends", [XS, YS, { xmin: 0, xmax: 7, n: 5 }], XY), it("spline", "xout", [XS, YS, { xout: [1.1, 5] }], XY),
  ...["mean", "min", "max"].map((ties) => it("spline", ties, [TX, YS, { ties }], XY)), it("spline", "ordered", [XS, YS, { ties: "ordered" }], XY),
  ...["fmm", "natural", "periodic", "monoH.FC", "hyman"].map((method) => it("splinefun", method, [XS, method === "periodic" ? [2, 4, 1, 3, 2] : UP, { method }], FUN)),
  it("splinefun", "plain", [XS, YS], FUN), it("splinefun", "ties", [TX, YS, { ties: "max" }], FUN), it("splinefun", "ordered", [XS, YS, { ties: "ordered" }], FUN),
  it("splinefunH", "plain", [XS, YS, [1, 0, -1, 0.5, 2]], FUN),
  it("polyroot", "plain", [[6, -5, 1, 0.3]], { r: "function(x) sort(Mod(x))", js: (r: { re: number[]; im: number[] }) => r.re.map((v, i) => Math.hypot(v, r.im[i]!)).sort((p, q) => p - q) }),
  ...derivatives("grad", curve, CURVE), ...derivatives("hessian", curve, CURVE), ...derivatives("jacobian", field, FIELD),
  it("integrate", "plain", [f1, 0, 3], { codeArgs: [F1, 0, 3], ...area }), it("integrate", "infinite", [(x: number) => Math.exp(-x * x), -Infinity, Infinity], { codeArgs: [ref("function(x) exp(-x^2)"), -Infinity, Infinity], ...area }),
  it("integrate", "options", [f1, 0, 3, { subdivisions: 50, relTol: 1e-9, absTol: 1e-10, stopOnError: false }], { codeArgs: [F1, 0, 3, { subdivisions: 50, relTol: 1e-9, absTol: 1e-10, stopOnError: false }], ...area }),
  it("optimize", "plain", [f1, 0, 1], { codeArgs: [F1, 0, 1], r: "function(x) c(x$minimum, x$objective)", js: (r: { optimum: number; objective: number }) => [r.optimum, r.objective] }),
  it("optimize", "maximum", [f1, 0, 3, { maximum: true, tol: 1e-8 }], { codeArgs: [F1, 0, 3, { maximum: true, tol: 1e-8 }], r: "function(x) c(x$maximum, x$objective)", js: (r: { optimum: number; objective: number }) => [r.optimum, r.objective], tolerance: 1e-7 }),
  it("uniroot", "plain", [f1, 0, 1], { codeArgs: [F1, 0, 1], ...root }),
  it("uniroot", "options", [f1, 0, 1, { tol: 1e-9, maxiter: 50, fLower: -0.2, fUpper: Math.exp(-1) - 0.2 }], { codeArgs: [F1, 0, 1, { tol: 1e-9, maxiter: 50, fLower: -0.2, fUpper: Math.exp(-1) - 0.2 }], ...root }),
  ...["yes", "upX"].map((extendInt) => it("uniroot", extendInt, [f1, 0, 0.1, { extendInt }], { codeArgs: [F1, 0, 0.1, { extendInt }], ...root })),
  optim("plain", {}), optim("nm", { method: "Nelder-Mead", control: { alpha: 1.1, beta: 0.45, gamma: 2.1, maxit: 300, abstol: -1e10 } }),
  optim("bfgs", { method: "BFGS", gr: rosenGrad, hessian: true }, { r: "function(x) c(x$par, x$value, x$hessian)", js: (r: { par: number[]; value: number; hessian: M }) => [r.par, r.value, r.hessian] }, { gr: RG }),
  optim("numeric", { method: "BFGS", control: { type: 2, ndeps: [1e-4, 1e-4], reltol: 1e-10, parscale: [1, 2], fnscale: 2 } }),
  optim("box", { method: "L-BFGS-B", lower: [-2, 0.5], upper: 0.8, control: { lmm: 4, factr: 1e5, pgtol: 1e-9 } }),
  optim("sann", { method: "SANN", control: { temp: 20, tmax: 5, maxit: 200 } }, { seed: 5 }),
  { id: "optim-brent", fn: "optim", args: [[0.5], ([x]: number[]) => f1(x!), { method: "Brent", lower: 0, upper: 1 }], codeArgs: [[0.5], F1, { method: "Brent", lower: 0, upper: 1 }], ...optimum },
  it("optimHess", "plain", [[1, 1.1], rosen], { codeArgs: [[1, 1.1], R], tolerance: 1e-7 }),
  it("optimHess", "options", [[1, 1.1], rosen, rosenGrad, { ndeps: 1e-4, parscale: [1, 2], fnscale: 2 }], { codeArgs: [[1, 1.1], R, RG, { ndeps: [1e-4, 1e-4], parscale: [1, 2], fnscale: 2 }], tolerance: 1e-7 }),
  // (settings of the search have no part in the Hessian)
  it("optimHess", "search", [[1, 1.1], rosen, undefined, { maxit: 5, reltol: 1e-3, abstol: 0, alpha: 1, beta: 0.5, gamma: 2, type: 1, lmm: 5, factr: 1e7, pgtol: 0, temp: 10, tmax: 10 }], { codeArgs: [[1, 1.1], R, undefined, { maxit: 5, reltol: 1e-3, abstol: 0, alpha: 1, beta: 0.5, gamma: 2, type: 1, lmm: 5, factr: 1e7, pgtol: 0, temp: 10, tmax: 10 }], tolerance: 1e-7 }),
  constrained("plain", {}), constrained("gradient", { grad: rosenGrad, method: "BFGS", mu: 1e-3, outerIterations: 50, outerEps: 1e-7, control: { reltol: 1e-10, maxit: 200 } }, { grad: RG, method: "BFGS", mu: 1e-3, outerIterations: 50, outerEps: 1e-7, control: { reltol: 1e-10, maxit: 200 } }),
  { ...constrained("hessian", { grad: rosenGrad, hessian: true, control: { abstol: -1e10, fnscale: 1, parscale: [1, 1], alpha: 1, beta: 0.5, gamma: 2 } }, { grad: RG, hessian: true, control: { abstol: -1e10, fnscale: 1, parscale: [1, 1], alpha: 1, beta: 0.5, gamma: 2 } }), r: "function(x) c(x$par, x$hessian)", js: (r: { par: number[]; hessian: M }) => [r.par, r.hessian], tolerance: 1e-4 },
  constrained("unused", { grad: rosenGrad, method: "BFGS", control: { type: 1, ndeps: [1e-3, 1e-3], lmm: 5, factr: 1e7, pgtol: 0 } }, { grad: RG, method: "BFGS", control: { type: 1, ndeps: [1e-3, 1e-3], lmm: 5, factr: 1e7, pgtol: 0 } }),
  { ...constrained("sann", { method: "SANN", control: { temp: 5, tmax: 5, maxit: 50 }, outerIterations: 2 }), seed: 3 },
  nlminb("plain", {}), nlminb("gradient", { gradient: rosenGrad, hessian: rosenHess, scale: [1, 2] }, { gradient: RG, hessian: RH, scale: [1, 2] }),
  nlminb("bounds", { lower: [-2, 0], upper: 0.8, control: { evalMax: 100, iterMax: 90, relTol: 1e-12, xTol: 1e-9, absTol: 0, trace: 0 } }),
  nlm("plain"), nlm("options", { hessian: true, typsize: [1, 2], fscale: 1, ndigit: 11, gradtol: 1e-8, stepmax: 100, steptol: 1e-8, iterlim: 200 }),
  it("ode", "plain", [[1, 0], [0, 0.5, 1, 2], decay], { codeArgs: [[1, 0], [0, 0.5, 1, 2], ref("function(t, y, p) list(c(-0.5 * y[1], y[1]))")] }),
  ...["euler", "rk2", "rk4"].map((method) => it("ode", method, [[1, 0], [0, 0.5, 1, 2], decay, [0.7], { method }], { codeArgs: [[1, 0], [0, 0.5, 1, 2], ref("function(t, y, p) list(c(-p[1] * y[1], y[1]))"), [0.7], { method }] })),
];
