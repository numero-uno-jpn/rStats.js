// The cases of the clean-room rewrite of 2026-12 (experiments/precleanroom-log.md): the code that a cloud session
// wrote directly while R's source could be read is rewritten from R's help, the TSDoc, the tests and the differences
// database, without reading the old bodies. Before a group is rewritten, scripts/precleanroom-bits.mjs records the
// results of the old code for these inputs (test/fixtures/precleanroom-bits.json); test/precleanroomBits.test.ts
// compares the new code with them. A difference is decided against R or a high-precision reference and recorded in
// the log; it is not taken over silently.
//
// Written for rStats.js.
import { bits } from "./summaryBitsInputs.js";
import { distSummary, type DistName } from "../../src/distributions/summary.js";
import { dkumar, pkumar, qkumar } from "../../src/distributions/kumaraswamy.js";
import { dinvgamma, pinvgamma, qinvgamma } from "../../src/distributions/invgamma.js";
import { dlaplace, plaplace, qlaplace } from "../../src/distributions/laplace.js";
import { dtriang, ptriang, qtriang } from "../../src/distributions/triangular.js";
import { dpareto, ppareto, qpareto } from "../../src/distributions/pareto.js";
import { darcsine, parcsine, qarcsine } from "../../src/distributions/arcsine.js";
import { rarcsine, rinvgamma, rkumar, rlaplace, rpareto, rtriang } from "../../src/random/extra.js";
import { runif } from "../../src/random/continuous.js";
import { setSeed } from "../../src/random/rng.js";
import { cummax, cummin, cumprod, cumsum, diff, mean, median, prod, range, sd, sum, variance, weightedMean } from "../../src/descriptive/basic.js";
import { cv, geometricMean, kurtosis, meanAD, modes, scale, skewness } from "../../src/descriptive/moments.js";
import { cut, findInterval, table, tabulate, unique } from "../../src/descriptive/table.js";
import { cor, cov } from "../../src/descriptive/cov.js";
import { ecdf, hist, pretty } from "../../src/descriptive/hist.js";
import { IQR, fivenum, mad, quantile } from "../../src/descriptive/quantile.js";
import { rank } from "../../src/descriptive/rank.js";
import { add, cbind, diag, divide, kronecker, matMul, matrix, multiply, outer, rbind, seq, subtract, t, type Operand } from "../../src/linalg/ops.js";
import { lu, prcomp, type PrcompOptions } from "../../src/linalg/lu.js";
import { setWarningHandler } from "../../src/internal/warnings.js";
import type { Sample } from "../../src/htest/types.js";
import { integrate, optimize, uniroot, unirootCore, type UnirootOptions } from "../../src/numerics/integrate.js";
import { grad, hessian, jacobian, type DerivOptions } from "../../src/numerics/deriv.js";
import { ode, type OdeFunc } from "../../src/numerics/ode.js";
import { erfcinv, erfinv, gammainc, perm } from "../../src/special/extra.js";
import { approx, barylag, hermiteInterp, spline, splinefun, splinefunH } from "../../src/numerics/interp.js";

/** A result as a JSON value with the bits of every number (so that -0, NaN and the last bit count) */
export function serial(v: unknown): unknown {
  if (typeof v === "number") return bits(v);
  if (typeof v === "bigint") return `${v}n`;
  if (v === null || v === undefined || typeof v === "string" || typeof v === "boolean") return v ?? null;
  if (ArrayBuffer.isView(v)) return Array.from(v as unknown as ArrayLike<number>, serial);
  if (Array.isArray(v)) return v.map(serial);
  if (v instanceof Map) return { $map: [...v].map(([k, x]) => [serial(k), serial(x)]) };
  if (typeof v === "function") return "[function]";
  if (typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as object).sort()) out[k] = serial((v as Record<string, unknown>)[k]);
    return out;
  }
  return String(v);
}

/** The result of a call, or its error (class and message) */
export function outcome(run: () => unknown): unknown {
  try {
    return serial(run());
  } catch (e) {
    return { $error: `${(e as Error).constructor?.name}: ${(e as Error).message}` };
  }
}

export interface PrecleanroomCase {
  group: string;
  name: string;
  run: () => unknown;
}

/** Every combination of the values of each key */
function grid(axes: Record<string, readonly (number | undefined)[]>): Record<string, number | undefined>[] {
  let out: Record<string, number | undefined>[] = [{}];
  for (const [k, values] of Object.entries(axes)) out = out.flatMap((o) => values.map((v) => ({ ...o, [k]: v })));
  return out;
}

const POSITIVE = [0.3, 1, 2.5, 40, 1e-300, 1e300, 0, -1, Infinity, NaN] as const;
const SHAPE = [0.3, 0.5, 1, 1.5, 2, 2.5, 3.5, 4.5, 40, 1e-300, 1e300, 0, -1, Infinity, NaN] as const;
const LOCATION = [-1e308, -2.5, 0, 1, 1e308, -Infinity, Infinity, NaN] as const;
const COUNT = [0, 1, 3, 10, 1e6, 2.5, 1e300, -1, Infinity, NaN] as const;
const PROB = [0, 0.3, 0.5, 1, 1e-300, 1 - 2 ** -53, -0.1, 1.5, NaN] as const;

/** G1: distSummary over the parameters of every distribution it knows */
function g1(): PrecleanroomCase[] {
  const sets: [DistName, Record<string, readonly (number | undefined)[]>][] = [
    ["norm", { mean: LOCATION, sd: POSITIVE }],
    ["lnorm", { meanlog: [...LOCATION, -800, 300], sdlog: [...POSITIVE, 5, 30] }],
    ["unif", { min: LOCATION, max: LOCATION }],
    ["exp", { rate: POSITIVE }],
    ["gamma", { shape: SHAPE, rate: POSITIVE }],
    ["gamma", { shape: SHAPE, scale: POSITIVE }],
    ["chisq", { df: SHAPE }],
    ["beta", { shape1: SHAPE, shape2: SHAPE }],
    ["t", { df: [...SHAPE, 1.2, 2.2, 4.2, 5] }],
    ["f", { df1: SHAPE, df2: [...SHAPE, 4.2, 6.2, 8.5, 9] }],
    ["cauchy", { location: LOCATION, scale: POSITIVE }],
    ["weibull", { shape: [...SHAPE, 20, 100, 0.05], scale: POSITIVE }],
    ["logis", { location: LOCATION, scale: POSITIVE }],
    ["binom", { size: COUNT, prob: PROB }],
    ["pois", { lambda: [...POSITIVE, 1e6, 1e-20, 3] }],
    ["geom", { prob: PROB }],
    ["nbinom", { size: [...POSITIVE, 3], prob: PROB }],
    ["nbinom", { size: [...POSITIVE, 3], mu: [...POSITIVE, 3] }],
    ["hyper", { m: COUNT, n: COUNT, k: COUNT }],
    ["invgamma", { alpha: [...SHAPE, 3.5, 4.5], beta: POSITIVE }],
    ["kumar", { a: [...SHAPE, 20], b: [...SHAPE, 20] }],
    ["pareto", { a: [...SHAPE, 3.5, 4.5], b: POSITIVE }],
    ["triang", { a: [-1e308, -2, 0, 1, NaN], b: [-1, 0, 2, 1e308, NaN], c: [-2, -0.5, 0, 0.5, 1, 2, NaN, undefined] }],
    ["laplace", { mu: LOCATION, sigma: POSITIVE }],
    ["arcsine", { a: LOCATION, b: LOCATION }],
  ];
  const out: PrecleanroomCase[] = [];
  const seen = new Set<string>();
  for (const [name, axes] of sets) {
    for (const p of [{}, ...grid(axes)]) {
      const key = `${name} ${JSON.stringify(p, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v))}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ group: "G1", name: key, run: () => distSummary(name, p) });
    }
  }
  out.push({ group: "G1", name: "unknown key ncp", run: () => distSummary("chisq", { df: 3, ncp: 1 }) });
  out.push({ group: "G1", name: "both rate and scale", run: () => distSummary("gamma", { shape: 2, rate: 1, scale: 1 }) });
  out.push({ group: "G1", name: "both prob and mu", run: () => distSummary("nbinom", { size: 2, prob: 0.5, mu: 1 }) });
  out.push({ group: "G1", name: "unknown distribution", run: () => distSummary("foo" as DistName, {}) });
  return out;
}

const key = (o: object): string => JSON.stringify(o, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v));

/** Points of x: fixed ones and fractions of the support [lo, hi] where it is finite */
function points(lo: number, hi: number): number[] {
  const fixed = [-Infinity, -1e308, -3, -1, -0.5, 0, 5e-324, 1e-300, 0.1, 0.25, 0.5, 0.75, 0.9, 1 - 2 ** -53, 1, 1.5, 3, 1e308, Infinity, NaN];
  const inner = Number.isFinite(lo) && Number.isFinite(hi) && lo < hi ? [0, 1e-12, 1e-3, 0.3, 0.5, 0.7, 1 - 1e-3, 1 - 1e-12, 1].map((t) => lo + (hi - lo) * t) : [];
  return [...fixed, ...inner];
}

const PS = [0, 5e-324, 1e-300, 1e-10, 0.1, 0.5, 0.9, 1 - 1e-10, 1 - 2 ** -53, 1, -0.1, 1.1, NaN];
const LOGPS = [-Infinity, -745, -700, -23, -2.3, -0.69, -0.105, -1e-10, -1e-300, 0, 0.1, NaN];

/** d (and log), p (four tails) and q (four tails) of a distribution at the points of its support */
function dpq(
  group: string,
  name: string,
  params: Record<string, number | undefined>,
  lo: number,
  hi: number,
  d: (x: number[], o: object) => unknown,
  p: (x: number[], o: object) => unknown,
  q: (x: number[], o: object) => unknown,
): PrecleanroomCase[] {
  const x = points(lo, hi);
  const k = `${name} ${key(params)}`;
  const out: PrecleanroomCase[] = [
    { group, name: `d${k}`, run: () => d(x, {}) },
    { group, name: `d${k} log`, run: () => d(x, { log: true }) },
  ];
  for (const lowerTail of [true, false]) {
    for (const logP of [false, true]) {
      const t = ` lowerTail ${lowerTail} logP ${logP}`;
      out.push({ group, name: `p${k}${t}`, run: () => p(x, { lowerTail, logP }) });
      out.push({ group, name: `q${k}${t}`, run: () => q(logP ? LOGPS : PS, { lowerTail, logP }) });
    }
  }
  return out;
}

/** G2: the distributions outside base R (extraDistr's names) and their random numbers */
function g2(): PrecleanroomCase[] {
  const G = "G2";
  const out: PrecleanroomCase[] = [];
  const SH = [0.3, 1, 2.5, 40, 1e-300, 1e300, 0, -1, Infinity, NaN];
  for (const [a, b] of grid({ a: SH, b: SH }).map((o) => [o.a!, o.b!])) {
    out.push(...dpq(G, "kumar", { a, b }, 0, 1, (x, o) => dkumar(x, a!, b!, o), (x, o) => pkumar(x, a!, b!, o), (x, o) => qkumar(x, a!, b!, o)));
  }
  for (const { alpha, beta } of grid({ alpha: SH, beta: [undefined, ...POSITIVE] })) {
    const o = beta === undefined ? {} : { beta };
    out.push(...dpq(G, "invgamma", { alpha, beta }, 0, Infinity, (x, t) => dinvgamma(x, alpha!, { ...o, ...t }), (x, t) => pinvgamma(x, alpha!, { ...o, ...t }), (x, t) => qinvgamma(x, alpha!, { ...o, ...t })));
  }
  for (const pr of grid({ mu: [undefined, ...LOCATION], sigma: [undefined, ...POSITIVE] })) {
    const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
    const mu = pr.mu ?? 0;
    out.push(...dpq(G, "laplace", pr, mu - 20, mu + 20, (x, t) => dlaplace(x, { ...o, ...t }), (x, t) => plaplace(x, { ...o, ...t }), (x, t) => qlaplace(x, { ...o, ...t })));
  }
  for (const pr of grid({ a: [undefined, -1e308, -2, 0, 1, NaN], b: [undefined, -1, 0, 2, 1e308, NaN], c: [undefined, -2, -0.5, 0, 0.5, 1, 2, NaN] })) {
    const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
    out.push(...dpq(G, "triang", pr, pr.a ?? -1, pr.b ?? 1, (x, t) => dtriang(x, { ...o, ...t }), (x, t) => ptriang(x, { ...o, ...t }), (x, t) => qtriang(x, { ...o, ...t })));
  }
  for (const pr of grid({ a: [undefined, ...SH], b: [undefined, ...POSITIVE] })) {
    const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
    const b = pr.b ?? 1;
    out.push(...dpq(G, "pareto", pr, b, b * 100, (x, t) => dpareto(x, { ...o, ...t }), (x, t) => ppareto(x, { ...o, ...t }), (x, t) => qpareto(x, { ...o, ...t })));
  }
  for (const pr of grid({ a: [undefined, ...LOCATION], b: [undefined, ...LOCATION] })) {
    const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
    out.push(...dpq(G, "arcsine", pr, pr.a ?? 0, pr.b ?? 1, (x, t) => darcsine(x, { ...o, ...t }), (x, t) => parcsine(x, { ...o, ...t }), (x, t) => qarcsine(x, { ...o, ...t })));
  }
  // random numbers: five draws and the next uniform (the stream after them), for three seeds
  const draw = (f: () => unknown) => (): unknown => {
    const r: unknown[] = [];
    for (const seed of [1, 42, 2026]) {
      setSeed(seed);
      let v: unknown;
      try {
        v = f();
      } catch (e) {
        v = { $error: `${(e as Error).constructor?.name}: ${(e as Error).message}` };
      }
      r.push(v, runif(1));
    }
    return r;
  };
  for (const n of [0, 1, 5]) {
    for (const [a, b] of grid({ a: SH, b: SH }).map((o) => [o.a!, o.b!])) out.push({ group: G, name: `rkumar ${n} ${key({ a, b })}`, run: draw(() => rkumar(n, a!, b!)) });
    for (const { alpha, beta } of grid({ alpha: SH, beta: [undefined, ...POSITIVE] }))
      out.push({ group: G, name: `rinvgamma ${n} ${key({ alpha, beta })}`, run: draw(() => rinvgamma(n, alpha!, beta === undefined ? {} : { beta })) });
    for (const pr of grid({ mu: [undefined, ...LOCATION], sigma: [undefined, ...POSITIVE] })) {
      const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
      out.push({ group: G, name: `rlaplace ${n} ${key(pr)}`, run: draw(() => rlaplace(n, o)) });
    }
    for (const pr of grid({ a: [undefined, -1e308, -2, 0, 1, NaN], b: [undefined, -1, 0, 2, 1e308, NaN], c: [undefined, -2, -0.5, 0, 0.5, 1, 2, NaN] })) {
      const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
      out.push({ group: G, name: `rtriang ${n} ${key(pr)}`, run: draw(() => rtriang(n, o)) });
    }
    for (const pr of grid({ a: [undefined, ...SH], b: [undefined, ...POSITIVE] })) {
      const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
      out.push({ group: G, name: `rpareto ${n} ${key(pr)}`, run: draw(() => rpareto(n, o)) });
    }
    for (const pr of grid({ a: [undefined, ...LOCATION], b: [undefined, ...LOCATION] })) {
      const o = Object.fromEntries(Object.entries(pr).filter(([, v]) => v !== undefined));
      out.push({ group: G, name: `rarcsine ${n} ${key(pr)}`, run: draw(() => rarcsine(n, o)) });
    }
  }
  for (const n of [-1, 2.5, NaN, Infinity]) out.push({ group: G, name: `rkumar n ${n}`, run: draw(() => rkumar(n, 2, 3)) });
  out.push({ group: G, name: "unknown key", run: () => outcome(() => dkumar(0.5, 2, 3, { foo: 1 } as object)) });
  return out;
}


/** Vectors for the descriptive statistics: scales, signs, zeros, NaN, infinities, empty, length 1, ties, extremes */
export const VECS: readonly (readonly number[])[] = [
  [],
  [5],
  [-0],
  [1, 2, 3, 4],
  [3, 1, 2],
  [4, 1, 3, 2],
  [0.1, 0.2, 0.3],
  [2, 4, 4, 4, 5, 5, 7, 9],
  [1, 2, 3, 10],
  [10, 20, 20, 30],
  [2, 2, 3, 3, 3, 1, 1],
  [1, 1, 1],
  [-0, 0, -0],
  [1, NaN, 3],
  [NaN],
  [NaN, NaN, 2],
  [Infinity, 1],
  [-Infinity, 1, Infinity],
  [Infinity, Infinity, 3],
  [-Infinity, -Infinity],
  [1e308, 1e308, -1e308],
  [1.7e308, 1.7e308, 1.7e308],
  [-1e308, -1e308, -1e308, -1e308, 1.5e308],
  [5e-324, 5e-324, 1e-323],
  [1e-300, 2e-300, 3e-300, 1e-310],
  [1e16, 1, -1e16, 3],
  [1e300, 1e300, 1e-300, 1e-300],
  [1e200, 1e200, 1e-200, -3],
  [-3, 2.5, 7, -1e10, 0.001],
  [0.30000000000000004, 0.1, 0.2],
  [1 + 2 ** -52, 1, 1 - 2 ** -53, 1],
  [3.5, -2, 0, 0, 9, -2, 3.5, 3.5],
  Array.from({ length: 37 }, (_, i) => Math.round(1000 * Math.sin(i * 1.7)) / 100),
  Array.from({ length: 200 }, (_, i) => (i * 7919) % 211 - 100.5),
  [1, 2, 3, 4, 5, 6],
  [1, 2, 3, 4, 100],
  [0.1 + 0.2, 0.3, 0.3000000000000001, 0.29999999999999993],
];

/** The options without the keys set to undefined (as a caller leaves them out) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const U = (o: object): any => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

function g3(): PrecleanroomCase[] {
  const G = "G3";
  const out: PrecleanroomCase[] = [];
  const add = (name: string, run: () => unknown) => out.push({ group: G, name, run });
  const NA = [{}, { naRm: true }, { naRm: false }];
  VECS.forEach((v, i) => {
    const t = `v${i}`;
    for (const o of NA) {
      const k = key(o);
      add(`sum ${t} ${k}`, () => sum(v, o));
      add(`prod ${t} ${k}`, () => prod(v, o));
      add(`variance ${t} ${k}`, () => variance(v, o));
      add(`sd ${t} ${k}`, () => sd(v, o));
      add(`median ${t} ${k}`, () => median(v, o));
      add(`range ${t} ${k}`, () => range(v, o));
      add(`geometricMean ${t} ${k}`, () => geometricMean(v, o));
      for (const unbiased of [undefined, true, false]) add(`cv ${t} ${k} ${unbiased}`, () => cv(v, U({ ...o, unbiased })));
      for (const trim of [undefined, 0, 0.1, 0.25, 0.4, 0.5, 0.6, -0.1, NaN]) add(`mean ${t} ${k} ${trim}`, () => mean(v, U({ ...o, trim })));
      for (const type of [undefined, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 10, 2.5]) {
        add(`quantile ${t} ${k} ${type}`, () => quantile(v, [0, 1e-300, 0.1, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 0.9, 1 - 2 ** -53, 1], U({ ...o, type })));
        add(`IQR ${t} ${k} ${type}`, () => IQR(v, U({ ...o, type })));
      }
      for (const mo of [{}, { center: 0 }, { constant: 1 }, { low: true }, { high: true }, { low: true, high: true }, { center: NaN }, { center: Infinity }]) {
        add(`mad ${t} ${k} ${key(mo)}`, () => mad(v, { ...o, ...mo }));
      }
    }
    add(`quantile1 ${t}`, () => quantile(v, 0.3));
    add(`quantileDefault ${t}`, () => quantile(v));
    add(`fivenum ${t}`, () => fivenum(v));
    add(`cumsum ${t}`, () => cumsum(v));
    add(`cumprod ${t}`, () => cumprod(v));
    add(`cummax ${t}`, () => cummax(v));
    add(`cummin ${t}`, () => cummin(v));
    for (const lag of [undefined, 1, 2, 3, 0, 2.5, NaN]) for (const differences of [undefined, 1, 2, 3, 0]) add(`diff ${t} ${lag} ${differences}`, () => diff(v, U({ lag, differences })));
    for (const type of [undefined, 1, 2, 3, 4]) {
      add(`skewness ${t} ${type}`, () => skewness(v, U({ type })));
      add(`kurtosis ${t} ${type}`, () => kurtosis(v, U({ type })));
    }
    add(`modes ${t}`, () => modes(v));
    for (const center of [undefined, "mean", "median", 2, NaN]) add(`meanAD ${t} ${center}`, () => meanAD(v, U({ center })));
    for (const so of [{}, { center: false }, { scale: false }, { center: false, scale: false }, { center: [1] }, { scale: [2] }, { center: [1, 2] }]) {
      add(`scale ${t} ${key(so)}`, () => scale(v, so as never));
    }
    for (const [wi, w] of [v.map(() => 1), v.map((_, j) => j), v.map((_, j) => (j % 2 === 0 ? 0 : 2.5)), v.map((_, j) => (j === 0 ? NaN : 1)), v.map((_, j) => (j === 0 ? -1 : 1e300)), v.map(() => 1e-320), [1]].entries()) {
      for (const o of NA) add(`weightedMean ${t} w${wi} ${key(o)}`, () => weightedMean(v, w, o));
    }
    add(`tabulate ${t}`, () => tabulate(v));
    add(`tabulate3 ${t}`, () => tabulate(v, 3));
    add(`tabulateO ${t}`, () => tabulate(v, { nbins: 2.7 }));
    for (const useNA of [undefined, "no", "ifany", "always"] as const) add(`table ${t} ${useNA}`, () => table(v, U({ useNA })));
    add(`unique ${t}`, () => unique(v));
    for (const br of [[0, 2, 4, 6], [-Infinity, 0, Infinity], [3, 1, 2, NaN], [1], 2, 3, 1, [0, 0, 1]] as (number | number[])[]) {
      for (const co of [{}, { right: false }, { includeLowest: true }, { right: false, includeLowest: true }]) add(`cut ${t} ${key(br as object)} ${key(co)}`, () => cut(v, br, co));
    }
    for (const vec of [[1, 2, 3], [], [2], [1, 1, 2, 3, 3], [-Infinity, 0, Infinity], [3, 2, 1]]) {
      for (const fo of [{}, { rightmostClosed: true }, { allInside: true }, { leftOpen: true }, { leftOpen: true, rightmostClosed: true }, { rightmostClosed: true, allInside: true }]) {
        add(`findInterval ${t} ${key(vec)} ${key(fo)}`, () => findInterval(v, vec, fo));
      }
    }
    for (const po of [{}, { n: 10 }, { n: 1 }, { n: 0 }, { n: 3, minN: 3 }, { shrinkSml: 0.1 }, { highUBias: 0 }, { u5Bias: 3 }, { n: -1 }, { n: 2.5 }, { highUBias: 100 }]) {
      add(`pretty ${t} ${key(po)}`, () => pretty(v, po));
    }
    for (const breaks of [undefined, "Sturges", "Scott", "FD", "Freedman-Diaconis", 3, 20, [-1e10, 0, 5, 1e10], [0, 10], [Infinity, 0]] as const) {
      // the outlier of v28 gives millions of Scott and FD cells (as in R)
      if (i === 28 && (breaks === "Scott" || breaks === "FD" || breaks === "Freedman-Diaconis")) continue;
      for (const ho of [{}, { right: false }, { includeLowest: false }, { right: false, includeLowest: false }]) {
        add(`hist ${t} ${key(breaks === undefined ? {} : { b: breaks })} ${key(ho)}`, () => hist(v, U({ breaks, ...ho })));
      }
    }
    add(`ecdf ${t}`, () => {
      const F = ecdf(v);
      return [-Infinity, -1, 0, 1, 2, 2.5, 3, 4, 1e308, Infinity, NaN].map((q) => F(q));
    });
    for (const tiesMethod of [undefined, "average", "first", "last", "random", "max", "min"] as const) {
      for (const naLast of [undefined, "last", "first", "keep"] as const) {
        add(`rank ${t} ${tiesMethod} ${naLast}`, () => {
          setSeed(7);
          return [rank(v, U({ tiesMethod, naLast })), runif(1)];
        });
      }
    }
  });
  // pairs and matrices for cov and cor
  const M1 = [[1, 2], [2, 4], [3, 5], [4, 9]];
  const M2 = [[1, NaN, 3], [2, 4, 1], [3, 5, NaN], [4, 9, 2], [0, 0, 0]];
  const M3 = [[1e308, 1, 2], [-1e308, 2, 2], [1e308, 3, 2]];
  const pairs: [string, unknown, unknown][] = [
    ["xy", [1, 2, 3, 4], [2, 4, 5, 9]],
    ["xyNaN", [1, NaN, 3, 4, 5], [2, 4, NaN, 9, 1]],
    ["xyInf", [1, Infinity, 3], [2, 4, 5]],
    ["xyTies", [1, 1, 2, 2, 3], [3, 3, 2, 1, 1]],
    ["xyConst", [1, 1, 1], [1, 2, 3]],
    ["xyShort", [1], [2]],
    ["xyEmpty", [], []],
    ["xyLen", [1, 2, 3], [1, 2]],
    ["xyBig", [1e308, -1e308, 1e308, 0], [1, 2, 3, 4]],
    ["xyTiny", [5e-324, 0, 1e-323, 5e-324], [1e-310, 2e-310, 0, 3e-310]],
    ["M1", M1, undefined],
    ["M2", M2, undefined],
    ["M3", M3, undefined],
    ["M1v", M1, [1, 0, 2, 5]],
    ["vM1", [1, 0, 2, 5], M1],
    ["M2M1", M2.slice(0, 4), M1],
    ["Mrow", [[1, 2, 3]], undefined],
    ["Mempty", [], undefined],
    ["Mragged", [[1, 2], [3]], undefined],
    ["F64", Float64Array.from([1, 2, 3]), Float64Array.from([3, 1, 2])],
  ];
  for (const [name, x, y] of pairs) {
    for (const method of [undefined, "pearson", "kendall", "spearman", "p", "k", "s", "x", "", "kend"]) {
      for (const use of [undefined, "everything", "all.obs", "complete.obs", "na.or.complete", "pairwise.complete.obs", "pair", "c", "e", "foo"]) {
        if (method !== undefined && use !== undefined && !(method === "pearson" || use === "everything")) continue;
        const o = U({ method, use });
        add(`cov ${name} ${method} ${use}`, () => (y === undefined ? cov(x as number[][], o) : cov(x as number[], y as number[], o)));
        add(`cor ${name} ${method} ${use}`, () => (y === undefined ? cor(x as number[][], o) : cor(x as number[], y as number[], o)));
      }
    }
    add(`cov2 ${name}`, () => cov(x as number[], y as number[]));
    add(`cor2 ${name}`, () => cor(x as number[], y as number[]));
  }
  for (const [name, m] of [["M1", M1], ["M2", M2], ["M3", M3], ["Mrow", [[1, 2, 3]]], ["one", [[2]]], ["Mempty", []]] as [string, number[][]][]) {
    for (const so of [{}, { center: false }, { scale: false }, { center: [1, 2] }, { scale: [2, 0] }, { center: [1, 2, 3] }, { center: false, scale: [1, -1] }]) {
      add(`scaleM ${name} ${key(so)}`, () => scale(m, so as never));
    }
  }
  add("unknown key sum", () => sum([1], { foo: 1 } as object));
  add("unknown key cov", () => cov([1, 2], [1, 2], { foo: 1 } as object));
  add("tabulate both", () => (tabulate as (...a: unknown[]) => unknown)([1, 2], 3, { nbins: 3 }));
  add("tabulate big", () => tabulate([1, 2.9, 3, -1, 0, 2 ** 31, 2 ** 31 - 1, -2.5], 4));
  add("tabulate nbins", () => [0, -1, NaN, Infinity, 1e10].map((n) => outcome(() => tabulate([1, 2], n))));
  add("pretty minN>n", () => pretty([0, 1], { n: 2, minN: 3 }));
  add("pretty tiny range", () => [[1, 1 + 1e-15], [1e300, 1e300], [0, 0], [-1e-300, 1e-300], [1e308, -1e308], [-5e-324, 5e-324], [123456789, 123456789.000001]].map((x) => outcome(() => pretty(x))));
  // quantile at the positions k / n (np an integer up to rounding) and k / 101, and hist with FD where the IQR is 0
  // (more extreme quantiles, then Scott): the designs of the comparison with R of 2026-12-08 (log section 9)
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 17, 30, 101]) {
    const x = Array.from({ length: n }, (_, i) => Math.round(10 * Math.sin(i * 2.3 + n)) / 10);
    const probs = [...Array.from({ length: n + 1 }, (_, k) => k / n), ...Array.from({ length: 102 }, (_, k) => k / 101)];
    for (let type = 1; type <= 9; type++) add(`quantileR n${n} type${type}`, () => quantile(x, probs, { type }));
  }
  for (const tail of [0, 2, 4, 8, 16, 32, 64, 128, 256, 600]) {
    for (const n of [40, 200, 1100]) {
      const x = new Array<number>(n).fill(5);
      if (tail > 0 && 2 * tail < n) for (let i = 0; i < tail; i++) {
        x[i] = 1;
        x[n - 1 - i] = 9;
      }
      x[Math.floor(n / 2) - 1] = 5.3;
      add(`histFD tail${tail} n${n}`, () => hist(x, { breaks: "FD" }).breaks);
    }
  }
  add("hist small", () => [[1, 2, 2, 3, 3, 3, 4], [1, 1, 1], [0], [1e308, -1e308], [1e-300, 2e-300]].map((x) => outcome(() => hist(x))));
  return out;
}


/** The result of f and the warnings it reported (through the warning handler) */
function warned(f: () => unknown): () => unknown {
  return () => {
    const w: string[] = [];
    const prev = setWarningHandler((m, s) => w.push(`${s}: ${m}`));
    try {
      return [outcome(f), w];
    } finally {
      setWarningHandler(prev);
    }
  };
}

function g4(): PrecleanroomCase[] {
  const G = "G4";
  const out: PrecleanroomCase[] = [];
  const add2 = (name: string, run: () => unknown) => out.push({ group: G, name, run: warned(run) });
  const OPS: [string, Operand][] = [
    ["s2", 2],
    ["s0", 0],
    ["sNaN", NaN],
    ["v0", []],
    ["v1", [3]],
    ["v2", [1, 2]],
    ["v3", [1, 2, 3]],
    ["v4", [1, -2, 3.5, 0]],
    ["v6", [1, 2, 3, 4, 5, 6]],
    ["vInf", [Infinity, -1, NaN]],
    ["vBig", [1e200, -1e200, 1e-200]],
    ["f64", Float64Array.from([2, 4, 8])],
    ["m22", [[1, 2], [3, 4]]],
    ["m23", [[1, 2, 3], [4, 5, 6]]],
    ["m32", [[1, 2], [3, 4], [5, 6]]],
    ["m11", [[7]]],
    ["m13", [[1, 2, 3]]],
    ["m31", [[1], [2], [3]]],
    ["mBig", [[1e300, 1e300], [-1e300, 1e300]]],
    ["mCancel", [[1e16, 1, -1e16], [1, 1, 1]]],
    ["mTiny", [[1e-200, 1e-200], [3e-200, 1]]],
    ["mNaN", [[1, NaN], [Infinity, 0]]],
    ["m0", []],
    ["mRagged", [[1, 2], [3]]],
    ["m20", [[], []]],
  ];
  for (const [a, x] of OPS) {
    for (const [b, y] of OPS) {
      add2(`matMul ${a} ${b}`, () => matMul(x, y));
      add2(`add ${a} ${b}`, () => add(x, y));
      add2(`subtract ${a} ${b}`, () => subtract(x, y));
      add2(`multiply ${a} ${b}`, () => multiply(x, y));
      add2(`divide ${a} ${b}`, () => divide(x, y));
      add2(`kronecker ${a} ${b}`, () => kronecker(x, y));
      add2(`cbind ${a} ${b}`, () => cbind(x, y));
      add2(`rbind ${a} ${b}`, () => rbind(x, y));
    }
    add2(`t ${a}`, () => t(x));
    add2(`diag ${a}`, () => diag(x));
    for (const o of [{ nrow: 3 }, { ncol: 2 }, { nrow: 2, ncol: 3 }, { nrow: 0 }, { nrow: 2.5 }, { nrow: -1 }, { nrow: NaN }]) add2(`diag ${a} ${key(o)}`, () => diag(x, o));
    add2(`cbind1 ${a}`, () => cbind(x));
    add2(`rbind1 ${a}`, () => rbind(x));
    add2(`cbind3 ${a}`, () => cbind(x, [9, 8], 0));
    add2(`rbind3 ${a}`, () => rbind(x, [9, 8], 0));
  }
  add2("cbind0", () => cbind());
  add2("rbind0", () => rbind());
  add2("cbind frames", () => cbind({ a: [1, 2] }, { b: [3, 4] }));
  add2("rbind frames", () => rbind({ a: [1, 2], b: [3, 4] }, { b: [5], a: [6] }));
  add2("cbind mix", () => (cbind as (...a: unknown[]) => unknown)({ a: [1, 2] }, [3, 4]));
  const VS: [string, Sample][] = [["v0", []], ["v1", [3]], ["v2", [1, 2]], ["v3", [1, -2, 0.5]], ["vInf", [Infinity, 0, NaN]], ["f64", Float64Array.from([2, 4])]];
  for (const [a, x] of VS) {
    for (const [b, y] of VS) {
      for (const fun of [undefined, "*", "+", "-", "/", "^", (p: number, q: number) => p * 10 + q] as const) {
        add2(`outer ${a} ${b} ${typeof fun === "function" ? "fn" : fun}`, () => outer(x, y, fun));
      }
      add2(`outerO ${a} ${b}`, () => outer(x, y, { fun: "-" }));
    }
  }
  add2("outer both", () => (outer as (...a: unknown[]) => unknown)([1], [2], "+", { fun: "-" }));
  add2("outer bad fun", () => outer([1], [2], "%" as "+"));
  for (const data of [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5], [7], [], 0, 2.5, NaN, Float64Array.from([1, 2])] as (number | Sample)[]) {
    for (const o of [{}, { nrow: 2 }, { ncol: 2 }, { nrow: 2, ncol: 3 }, { nrow: 3, ncol: 4 }, { nrow: 4, ncol: 1 }, { nrow: 0 }, { ncol: 0 }, { nrow: 0, ncol: 0 }, { nrow: 2, byrow: true }, { nrow: 3, ncol: 2, byrow: true }, { nrow: 2.7 }, { nrow: -1 }, { nrow: Infinity }, { nrow: 5, ncol: 4 }]) {
      add2(`matrix ${key(typeof data === "number" ? [data] : Array.from(data))} ${typeof data === "number" ? "n" : "v"} ${key(o)}`, () => matrix(data, o));
    }
  }
  const S = [undefined, 0, 1, 2.5, -3, 10, 1e15, NaN, Infinity] as const;
  for (const from of S) {
    for (const to of S) {
      add2(`seq ${from} ${to}`, () => seq(from, to));
      for (const o of [{ by: 0.25 }, { by: -1 }, { by: 0 }, { by: 3 }, { by: 0.1 }, { lengthOut: 3 }, { lengthOut: 1 }, { lengthOut: 0 }, { lengthOut: 2.5 }, { lengthOut: -1 }, { by: 2, lengthOut: 4 }, { by: NaN }, { lengthOut: NaN }]) {
        add2(`seq ${from} ${to} ${key(o)}`, () => seq(from, to, o));
      }
    }
  }
  const LU: [string, number[][]][] = [
    ["2", [[1, 2], [3, 4]]],
    ["3", [[2, 1, 1], [4, -6, 0], [-2, 7, 2]]],
    ["sing", [[1, 2], [2, 4]]],
    ["zero", [[0, 0], [0, 0]]],
    ["wide", [[1, 2, 3], [4, 5, 6]]],
    ["tall", [[1, 2], [3, 4], [5, 6]]],
    ["one", [[5]]],
    ["zero1", [[0]]],
    ["ties", [[1, 2], [-1, 3]]],
    ["tiny", [[1e-310, 1], [1e-311, 2]]],
    ["big", [[1e308, 1], [1e300, 1e308]]],
    ["nan", [[1, NaN], [2, 3]]],
    ["inf", [[1, Infinity], [2, 3]]],
    ["empty", []],
    ["ragged", [[1, 2], [3]]],
    ["sing3", [[1, 2, 3], [2, 4, 6], [1, 0, 1]]],
    ["f64", [Float64Array.from([4, 3]), Float64Array.from([6, 3])] as unknown as number[][]],
    ["hilbert", Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => 1 / (i + j + 1)))],
  ];
  for (const [name, m] of LU) add2(`lu ${name}`, () => lu(m));
  const PC: [string, number[][]][] = [
    ["a", [[1, 2], [2, 1], [3, 4], [4, 3]]],
    ["b", [[2.5, 1, 0], [0.5, 3, 1], [1, 1, 1], [4, 0, 2], [3, 2, 5]]],
    ["wide", [[1, 2, 3], [4, 6, 5]]],
    ["const", [[1, 2], [1, 3], [1, 5]]],
    ["one", [[1, 2, 3]]],
    ["nan", [[1, NaN], [2, 3], [4, 4]]],
    ["big", [[1e300, 1], [-1e300, 2], [3e299, 4]]],
  ];
  for (const [name, m] of PC) {
    for (const o of [{}, { scale: true }, { center: false }, { center: [1, 1] }, { scale: [2, 1] }, { rank: 1 }, { rank: 1.9 }, { rank: 0 }, { rank: 10 }, { tol: 0.5 }, { tol: 0 }, { rank: NaN }, { center: [1, 2, 3, 4, 5] }]) {
      add2(`prcomp ${name} ${key(o)}`, () => prcomp(m, o as PrcompOptions));
    }
  }
  return out;
}


function g5(): PrecleanroomCase[] {
  const G = "G5";
  const out: PrecleanroomCase[] = [];
  const add5 = (name: string, run: () => unknown) => out.push({ group: G, name, run: warned(run) });
  // integrate: integrands with known behaviour, finite and infinite ranges, options and errors
  const FN: [string, (x: number) => number][] = [
    ["gauss", (x) => Math.exp((-x * x) / 2)],
    ["poly", (x) => x * x - 3 * x + 1],
    ["sqrt", (x) => Math.sqrt(Math.abs(x))],
    ["inv", (x) => 1 / x],
    ["invsqrt", (x) => 1 / Math.sqrt(Math.abs(x))],
    ["osc", (x) => Math.sin(50 * x)],
    ["cauchy", (x) => 1 / (1 + x * x)],
    ["exp", (x) => Math.exp(-x)],
    ["const", () => 2.5],
    ["nan", (x) => (x > 0.5 ? NaN : 1)],
    ["inf", (x) => (x === 0 ? Infinity : 1)],
    ["tiny", (x) => 1e-300 * Math.exp(-x * x)],
  ];
  const LIM: [number, number][] = [[0, 1], [-1, 1], [1, 0], [0, 0], [-Infinity, Infinity], [0, Infinity], [-Infinity, 0], [Infinity, -Infinity], [Infinity, Infinity], [NaN, 1], [0, 1e10], [-1e300, 1e300]];
  for (const [fn, f] of FN) {
    for (const [a, b] of LIM) add5(`integrate ${fn} ${a} ${b}`, () => integrate(f, a, b));
    for (const o of [{ subdivisions: 2 }, { subdivisions: 0 }, { relTol: 1e-12 }, { relTol: 1e-20, absTol: 0 }, { absTol: 1e-3 }, { stopOnError: false, subdivisions: 1 }, { stopOnError: false }, { subdivisions: 2.5 }]) {
      add5(`integrate ${fn} 0 1 ${key(o)}`, () => integrate(f, 0, 1, o));
      add5(`integrate ${fn} 0 Inf ${key(o)}`, () => integrate(f, 0, Infinity, o));
    }
  }
  // optimize and uniroot
  const OF: [string, (x: number) => number][] = [
    ["quad", (x) => (x - 1 / 3) ** 2],
    ["sin", (x) => Math.sin(x)],
    ["abs", (x) => Math.abs(x - 0.7)],
    ["flat", () => 1],
    ["nan", (x) => (x > 0.5 ? NaN : x)],
    ["inf", (x) => (x > 0.5 ? Infinity : -x)],
    ["minf", (x) => (x < 0.2 ? -Infinity : x)],
    ["cubic", (x) => x * x * x - 2 * x - 5],
    ["lin", (x) => 2 * x - 1],
    ["sq2", (x) => x * x - 2],
    ["step", (x) => (x < 0.3 ? -1 : 1)],
    ["root0", (x) => x],
  ];
  const RNG: [number, number][] = [[0, 1], [-3, 3], [1, 0], [0, 0], [-Infinity, 1], [0, NaN], [1, 2], [2, 3], [-1e300, 1e300]];
  for (const [fn, f] of OF) {
    for (const [a, b] of RNG) {
      for (const o of [{}, { maximum: true }, { tol: 1e-10 }, { tol: 0 }, { tol: -1 }]) add5(`optimize ${fn} ${a} ${b} ${key(o)}`, () => optimize(f, a, b, o));
      for (const o of [{}, { tol: 1e-12 }, { tol: 0 }, { maxiter: 3 }, { extendInt: "yes" }, { extendInt: "upX" }, { extendInt: "downX" }, { extendInt: "y" }, { extendInt: "u" }, { extendInt: "x" }, { extendInt: "yes", maxiter: 5 }, { fLower: -1, fUpper: 1 }, { fLower: NaN }, { fLower: 1, fUpper: 2 }]) {
        add5(`uniroot ${fn} ${a} ${b} ${key(o)}`, () => uniroot(f, a, b, o as UnirootOptions));
        add5(`unirootCore ${fn} ${a} ${b} ${key(o)}`, () => unirootCore(f, a, b, o as UnirootOptions));
      }
    }
  }
  // derivatives
  const DF: [string, (x: number[]) => number][] = [
    ["sq", (x) => x[0]! ** 2 + Math.sin(x[1]!)],
    ["prod", (x) => x[0]! ** 2 * x[1]! ** 2],
    ["exp", (x) => Math.exp(x[0]! * x[1]!)],
    ["one", (x) => Math.log(x[0]!)],
    ["abs", (x) => Math.abs(x[0]!) + x[1]! ** 3],
    ["three", (x) => x[0]! * x[1]! * x[2]! + x[2]! ** 4],
  ];
  const DX: number[][] = [[1, 0], [2, 3], [1e-8, 5], [0, 0], [1e8, -2], [-1.5, 0.25], [0.5], [1, 2, 3], []];
  for (const [fn, f] of DF) {
    for (const x of DX) {
      for (const o of [{}, { method: "simple" }, { r: 2 }, { r: 1 }, { d: 1e-2 }, { eps: 1e-6 }, { zeroTol: 0 }, { d: 0 }, { eps: 0 }, { r: 0 }, { r: 600 }, { method: "complex" }, { eps: NaN }, { zeroTol: 10 }]) {
        add5(`grad ${fn} ${key(x)} ${key(o)}`, () => grad(f, x, o as DerivOptions));
        add5(`hessian ${fn} ${key(x)} ${key(o)}`, () => hessian(f, x, o as DerivOptions));
        add5(`jacobian ${fn} ${key(x)} ${key(o)}`, () => jacobian((y) => [f(y), 2 * f(y) + y.length, Math.cos(y[0] ?? 0)], x, o as DerivOptions));
      }
    }
  }
  add5("jacobian empty out", () => jacobian(() => [], [1, 2]));
  // ode
  const OD: [string, number[], OdeFunc, number[]][] = [
    ["decay", [1], (t, y, p) => [-p[0]! * y[0]!], [0.7]],
    ["osc", [1, 0], (t, y) => [y[1]!, -y[0]!], []],
    ["time", [0], (t) => [Math.cos(t)], []],
    ["lv", [10, 5], (t, y, p) => [p[0]! * y[0]! - p[1]! * y[0]! * y[1]!, -p[2]! * y[1]! + p[1]! * y[0]! * y[1]!], [1.1, 0.4, 0.4]],
    ["bad", [1, 2], () => [1], []],
    ["zero", [3], () => [0], []],
  ];
  const TIMES: number[][] = [[0, 0.5, 1], [0, 0.1, 0.3, 0.7, 2], [0], [], [1, 0], [0, 0, 1], [-1e308, 1e308], [0, NaN, 1], [0, Infinity]];
  for (const [fn, y, f, p] of OD) {
    for (const times of TIMES) {
      for (const method of [undefined, "euler", "rk2", "rk4", "rk45"]) add5(`ode ${fn} ${key(times)} ${method}`, () => ode(y, times, f, p, U({ method })));
    }
  }
  // gammainc, erfinv, erfcinv, perm
  const GX = [0, 1e-300, 1e-10, 0.1, 0.5, 1, 2, 3, 10, 100, 170, 172, 200, 1000, 1e5, 1e10, 1e300, Infinity, -1, NaN];
  for (const x of GX) for (const a of GX) add5(`gammainc ${x} ${a}`, () => gammainc(x, a));
  for (const v of [-2, -1, -0.9999999, -0.5, -0.3, -1e-10, -1e-300, -0, 0, 1e-300, 1e-20, 1e-8, 0.1, 0.25, 0.4999999, 0.5, 0.75, 0.9, 0.999, 1 - 1e-10, 1 - 2 ** -53, 1, 1.5, 2, 2.5, NaN, 5e-324]) {
    const t = Object.is(v, -0) ? "-0" : String(v);
    add5(`erfinv ${t}`, () => erfinv(v));
    add5(`erfcinv ${t}`, () => erfcinv(v));
  }
  const PN = [0, 1, 2, 2.5, 5, 10, 20, 100, 170, 171, 1000, 1e6, 1e15, 1e300, Infinity, -1, NaN, 0.5, 1e-10];
  for (const n of PN) for (const k of PN) add5(`perm ${n} ${k}`, () => perm(n, k));
  for (const [n, k] of [[1e6, 2.5], [30, 2.5], [10, 9.999999], [3.5, 4.5], [3.5, 5], [2.5, 4], [1001, 1001], [2000, 1500], [50, 49.5]]) add5(`perm2 ${n} ${k}`, () => perm(n!, k!));
  return out;
}

function g5interp(): PrecleanroomCase[] {
  const G = "G5";
  const out: PrecleanroomCase[] = [];
  const add5 = (name: string, run: () => unknown) => out.push({ group: G, name, run: warned(run) });
  const XY: [string, number[], number[]][] = [
    ["sq", [1, 2, 3, 4], [1, 4, 9, 16]],
    ["uns", [3, 1, 2, 5, 4], [9, 1, 4, 25, 16]],
    ["ties", [1, 2, 2, 3, 4, 4, 4], [1, 5, 3, 4, 6, 2, 7]],
    ["nan", [1, NaN, 3, 4, 5], [2, 3, NaN, 1, 0]],
    ["one", [2], [5]],
    ["two", [0, 1], [0, 2]],
    ["empty", [], []],
    ["mono", [0, 1, 2, 3, 4, 5], [0, 0.1, 0.5, 2, 2.1, 5]],
    ["dec", [0, 1, 2, 3, 4], [10, 8, 8, 3, 0]],
    ["per", [0, 1, 2, 3, 4], [1, 2, 0, -1, 1]],
    ["perd", [0, 1, 2, 3], [1, 2, 0, 3]],
    ["huge", [-1e308, 0, 1e308], [0, 1, 1e308]],
    ["hugey", [0, 1, 2], [-1e308, 1e308, 0]],
    ["tiny", [0, 1e-300, 2e-300, 3e-300], [1, 2, 0, 1]],
    ["inf", [1, 2, 3], [1, Infinity, 3]],
    ["len", [1, 2, 3], [1, 2]],
    ["osc", [0, 0.5, 1, 1.5, 2, 2.5, 3], [0, 1, 0, -1, 0, 1, 0]],
  ];
  const XO = [-1, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.999, 4, 5, 1e-300, 2.5e-300, -1e308, 5e307, 1e308, NaN];
  for (const [name, x, y] of XY) {
    for (const o of [{}, { method: "constant" }, { method: "constant", f: 0.5 }, { method: "constant", f: 1 }, { method: "c" }, { method: "x" }, { rule: 2 }, { rule: [1, 2] }, { rule: 3 }, { yleft: -7, yright: 7 }, { f: 2, method: "constant" }, { ties: "min" }, { ties: "max" }, { ties: "ordered" }, { ties: (v: number[]) => v[v.length - 1]! }, { n: 4 }, { n: 0.5 }]) {
      const label = "ties" in o && typeof o.ties === "function" ? "tiesFn" : key(o);
      add5(`approx ${name} ${label}`, () => approx(x, y, U({ xout: XO, ...o })));
    }
    add5(`approxN ${name}`, () => approx(x, y));
    for (const method of [undefined, "fmm", "natural", "periodic", "hyman", "foo"]) {
      add5(`spline ${name} ${method}`, () => spline(x, y, U({ method, xout: XO })));
      add5(`splineN ${name} ${method}`, () => spline(x, y, U({ method, n: 7 })));
      add5(`splineMM ${name} ${method}`, () => spline(x, y, U({ method, n: 5, xmin: -1, xmax: 6 })));
    }
    for (const method of [undefined, "fmm", "natural", "periodic", "hyman", "monoH.FC"]) {
      for (const ties of [undefined, "ordered", "max"]) {
        add5(`splinefun ${name} ${method} ${ties}`, () => {
          const s = splinefun(x, y, U({ method, ties }));
          return [0, 1, 2, 3, 2.5, -1].map((d) => outcome(() => s(XO, d)));
        });
      }
    }
    add5(`splinefunH ${name}`, () => {
      const s = splinefunH(x, y, x.map((v, i) => (i % 2 === 0 ? 1 : -0.5)));
      return [0, 1, 2, 3, 4].map((d) => outcome(() => s(XO, { deriv: d })));
    });
    add5(`barylag ${name}`, () => barylag(x, y, XO.filter((v) => v >= 0 && v <= 4)));
    add5(`barylagAll ${name}`, () => barylag(x, y, XO));
    add5(`hermiteInterp ${name}`, () => hermiteInterp(x, y, y.map((v) => v / 2), XO));
  }
  add5("splinefun both", () => (splinefun([1, 2, 3], [1, 2, 3]) as (...a: unknown[]) => unknown)([1.5], 1, { deriv: 1 }));
  add5("barylag many", () => barylag(Array.from({ length: 30 }, (_, i) => Math.cos((Math.PI * i) / 29)), Array.from({ length: 30 }, (_, i) => Math.exp(Math.cos((Math.PI * i) / 29))), [-0.99, -0.5, 0, 0.3, 0.999]));
  add5("hermite many", () => hermiteInterp([0, 1, 2, 3, 4, 5], [1, 2, 0, 1, 3, 2], [0, 1, -1, 0.5, 2, 0], [0.25, 1.5, 4.75]));
  return out;
}

/** The cases of every group, in a fixed order */
export function precleanroomCases(): PrecleanroomCase[] {
  return [...g1(), ...g2(), ...g3(), ...g4(), ...g5(), ...g5interp()];
}
