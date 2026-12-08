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

/** The cases of every group, in a fixed order */
export function precleanroomCases(): PrecleanroomCase[] {
  return [...g1()];
}
