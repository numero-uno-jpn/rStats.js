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

/** The cases of every group, in a fixed order */
export function precleanroomCases(): PrecleanroomCase[] {
  return [...g1(), ...g2()];
}
