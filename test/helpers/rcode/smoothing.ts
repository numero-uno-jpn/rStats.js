// The cases of the smoothers and splines (src/rcode/smoothing.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const seq = Array.from({ length: 40 }, (_, i) => i);
const round = (v: number): number => Math.round(1000 * v) / 1000;
const x = seq.map((i) => round(i / 4 + 0.1 * Math.sin(i * i)));
const z = seq.map((i) => round(Math.cos(i * 1.9) * 3));
const y = seq.map((i) => round(Math.sin(x[i]!) * 2 + 0.3 * z[i]! + 0.4 * Math.sin(i * i * 1.3)));
const w = seq.map((i) => 1 + (i % 3) / 2);
const d: Columns = { x, z, y, w, m: x.map((v, i) => (i === 7 ? null : v)) };
const XZ = x.map((v, i) => [v, z[i]!]);
const at = [0.5, 3.3, 7];

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
const near = { tolerance: 1e-7, absolute: 1e-8 };
const LOESS: Pair = { r: "function(x) c(fitted(x), x$enp, x$s, x$trace.hat)", js: (f) => [f.fitted, f.enp, f.s, f.traceHat] };
const FITTED: Pair = { r: "function(x) fitted(x)", js: (f) => f.fitted };
const XY: Pair = { r: "function(x) c(x$x, x$y)", js: (f) => [f.x, f.y] };
const Y: Pair = { r: "function(x) c(x$y)", js: (f) => f.y ?? f };
const V: Pair = { r: "function(x) c(x)", js: (f) => (Array.isArray(f) ? f : f.y) };
const M: Pair = { r: "function(x) c(t(x))", js: (f) => (Array.isArray(f) ? f : f.basis) };
const SPLINE: Pair = { r: "function(x) c(t(coef(x)), splineKnots(x))", js: (f) => [f.coefficients, f.knots] };
const SM: Pair = { r: "function(x) c(x$y, x$df, x$lambda)", js: (f) => [f.y, f.df, f.lambda] };
const lo = { frames: { d }, made: { fit: { fn: "loess", args: ["y ~ x", ref("d")] } } };
const up = [1, 2, 4, 5, 7, 8, 11], go = [1, 3, 3.5, 6, 6.8, 8, 9];
const spline = { made: { s: { fn: "interpSpline", args: [up, go] } } };

export const smoothingCases: AreaCase[] = [
  c("loess", "plain", [x, y], LOESS, near),
  c("loess", "options", [x, y, { span: 0.5, degree: 1, family: "gaussian", surface: "direct", statistics: "approximate", traceHat: "exact" }], LOESS, near),
  c("loess", "symmetric", [x, y, { family: "symmetric", iterations: 3, cell: 0.3, statistics: "none" }], FITTED, { tolerance: 1e-5, absolute: 1e-5 }),
  c("loess", "weights", [x, y, { weights: w, enpTarget: 5 }], FITTED, near),
  c("loess", "two", [XZ, y, { surface: "interpolate", parametric: [1], dropSquare: [1], normalize: false }], LOESS, near),
  c("loess", "formula", ["y ~ m + z", { ...d }, { naAction: "omit" }], LOESS, near),
  c("loess", "wide", [XZ, y, { span: 1.5 }], LOESS, near),
  c("anovaLoess", "plain", [ref("fit"), ref("two")], { r: "function(x) c(x[, 1], x[, 2], x[2, 3:4])", js: (f) => [f.enp, f.rss, f.fValue[1], f.pValue[1]] }, { frames: { d }, made: { ...lo.made, two: { fn: "loess", args: ["y ~ x", ref("d"), { span: 0.5 }] } }, tolerance: 1e-2 }),
  c("predictLoess", "plain", [ref("fit"), at], V, { ...lo, ...near, js: (f: Any) => f.fit ?? f }),
  c("predictLoess", "se", [ref("fit"), at, { se: true }], { r: "function(x) c(x$fit, x$se.fit, x$residual.scale, x$df)", js: (f) => [f.fit, f.se, f.residualScale, f.df] }, { ...lo, ...near }),
  c("predictLoess", "two", [ref("fit"), [[1, 0], [5, 1]]], V, { made: { fit: { fn: "loess", args: [XZ, y] } }, ...near, js: (f: Any) => f.fit ?? f }),
  c("loessSmooth", "plain", [x, y], XY, near),
  c("loessSmooth", "options", [x, y, { span: 0.5, degree: 2, family: "gaussian", evaluation: 9 }], XY, near),
  c("ksmooth", "plain", [x, y, { bandwidth: 1 }], XY),
  c("ksmooth", "grid", [x, y, { kernel: "normal", bandwidth: 2, rangeX: [1, 8], nPoints: 12 }], XY, near),
  c("ksmooth", "points", [x, y, { bandwidth: 2, xPoints: at }], XY),
  c("runmed", "plain", [y, 5], V),
  c("runmed", "options", [[1, 4, null, 2, 8, 5, 7, 3, 9], 3, { endrule: "keep", naAction: "-Big_alternate" }], V),
  c("smoothEnds", "plain", [y, 5], V),
  c("smoothEnds", "default", [y], V),
  c("smoothSpline", "plain", [x, y], SM, { tolerance: 1e-5, absolute: 1e-6 }),
  c("smoothSpline", "df", [x, y, { df: 8, w, allKnots: true, tol: 1e-5 }], SM, { tolerance: 1e-4, absolute: 1e-5 }),
  c("smoothSpline", "spar", [x, y, { spar: 0.6, nknots: 12 }], SM, near),
  c("smoothSpline", "lambda", [x, y, { lambda: 0.001 }], SM, near),
  c("smoothSpline", "search", [x, y, { cv: false, dfOffset: 1, penalty: 1.2, controlSpar: { low: -1, high: 1.4, tol: 1e-6, eps: 1e-6, maxit: 200 } }], SM, { tolerance: 1e-4, absolute: 1e-5 }),
  c("predictSmoothSpline", "plain", [ref("fit"), at, { deriv: 1 }], { ...Y, js: (f) => f.y ?? f }, { made: { fit: { fn: "smoothSpline", args: [x, y, { spar: 0.6 }] } }, ...near }),
  c("nknotsSmspl", "plain", [500], { r: "function(x) x", js: (f) => f }),
  c("supsmu", "plain", [x, y], XY, near),
  c("supsmu", "options", [seq.map((i) => i / 40), y, { span: 0.3, wt: w, periodic: true }], XY, near),
  c("supsmu", "bass", [x, y, { span: "cv", bass: 5 }], XY, near),
  c("tukeySmooth", "plain", [y], V),
  c("tukeySmooth", "options", [y, { kind: "3R", twiceit: true, endrule: "copy", doEnds: true }], V),
  ...(["3RS3R", "3RSS", "3RSR", "3R", "3", "S"] as const).flatMap((kind) => [{}, { twiceit: true }, { endrule: "copy" }, { doEnds: true }].filter((o) => !("endrule" in o && kind.includes("RS"))).map((o, i) => c("tukeySmooth", `${kind}-${i}`, [y, { kind, ...o }], V))),
  c("isoreg", "plain", [y], { r: "function(x) c(x$yf, x$iKnots)", js: (f) => [f.yf, f.iKnots] }),
  c("isoreg", "xy", [z, y], { r: "function(x) c(x$yf, x$iKnots)", js: (f) => [f.yf, f.iKnots] }),
  c("bs", "df", [x, { df: 6 }], M, { absolute: 1e-12 }),
  c("bs", "options", [x, { knots: [2, 5], degree: 2, intercept: true, boundaryKnots: [0, 9], warnOutside: false }], M, { absolute: 1e-12 }),
  c("ns", "df", [x, { df: 4 }], M, { absolute: 1e-12 }),
  c("ns", "options", [x, { knots: [2, 5], intercept: true, boundaryKnots: [0, 9] }], M, { absolute: 1e-12 }),
  c("predictBasis", "plain", [ref("fit"), at], M, { made: { fit: { fn: "ns", args: [x, { df: 3 }] } }, absolute: 1e-12 }),
  c("splineDesign", "plain", [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4.5, 6.2]], M),
  c("splineDesign", "options", [[1, 2, 3, 4, 5, 6, 7, 8], [2.5, 6.2], { ord: 3, derivs: [1, 0], outerOk: true }], M),
  c("interpSpline", "plain", [up, go], SPLINE, { absolute: 1e-11 }),
  c("interpSpline", "b", [up, go, { bSpline: true }], { r: "function(x) c(coef(x), splineKnots(x))", js: (f) => [f.coefficients, f.knots] }, { absolute: 1e-11 }),
  c("periodicSpline", "plain", [up, go, { period: 12, ord: 4 }], { r: "function(x) c(coef(x), splineKnots(x))", js: (f) => [f.coefficients, f.knots] }, { absolute: 1e-10 }),
  c("polySpline", "plain", [ref("s")], SPLINE, { made: { s: { fn: "interpSpline", args: [up, go, { bSpline: true }] } }, absolute: 1e-10 }),
  c("backSpline", "plain", [ref("s")], { r: "function(x) c(t(coef(x)[1:6, ]), splineKnots(x))", js: (f) => [f.coefficients.slice(0, 6), f.knots] }, { ...spline, absolute: 1e-10 }),
  c("splineKnots", "plain", [ref("s")], V, spline),
  c("splineOrder", "plain", [ref("s")], { r: "function(x) x", js: (f) => f }, spline),
  c("predictSpline", "plain", [ref("s"), at, { deriv: 1 }], XY, { ...spline, absolute: 1e-11 }),
];
