// The audit of invariance without R (1.40.2's edge check, part A-2: experiments/edgeall-log.md). For the cases of a
// fuzz experiment, through the same calls as the comparison with R, the data of the input are scaled by a power of 2
// or moved by a constant, both exact, and each number of the answer is checked against the rule it follows at
// moderate sizes:
// - scale: the data times 2^5 and 2^10 decide whether a number goes as v s^p (p from -3 to 3) or as v + q log s; a
//   number that follows one of them is predicted at 2^600 and 2^-600, where an honest answer is the prediction, or
//   Infinity or 0 where the prediction leaves the range of doubles. Numbers that follow no rule are not scale
//   covariant there and are not checked (no false alarm from them).
// - translation: the data, rounded to the grid 2^-10 (the base answer is taken on them too), plus 2^4 and 2^8 decide
//   whether a number goes as v + a c (a a whole number); one that does is checked at c = 2^24 (1.7e7, the size of
//   common parts in real data), where the data are still exact and a careless sum of squares loses about 6 digits,
//   while a covariate's spread (about 10) stays above lm's rank tolerance (1e-7 of the column): at 2^40 lm, as R's,
//   takes such a covariate for the intercept.
// A finding is written as one JSON line to the file named by FUZZ_METAMORPHIC; nothing is asserted.
//
// Reading the scale findings (experiments/scalesilent-log.md, 2026-12-10): near 2^±1000 any sum of squares leaves the
// range, so most silent findings there are that alone. Rerun the cases of a finding with FUZZ_METAMORPHIC_LIMIT=500
// (squares in the range) and 250 (fourth powers) and FUZZ_CASES_FILE (the cases only): what is still wrong at 250,
// with base data inside 2^±250 (not the 1.35.1 axis near 1e±300), is worth a probe. The false alarms of that survey
// are handled here (2026-12-10): options in the units of the data (std.dev, xmin, newmods and equivalence bounds
// scaled or moved with it; sigma2 and cov scaled by its square: VARIANCE_OPTS), variances in the data (vi: scaled by
// the square, not moved: VARIANCE_DATA), options whose units depend on the design (init, start, a Box-Cox lambda: the
// case is not scaled: scaleSkip), functions absolute by design (numDeriv's steps, nlm's gradtol, cobalt's sqrt(eps),
// alias's 1e-12, nls's self-start models at fixed parameters, objects given whole: LEFT_OUT with kind "scale"), and
// answers with a warning (a finding whose scaled answer warned carries `warned`: a poisson glm on counts times 2^-100
// warns that it did not converge; it is not silent). Survival's timefix is left: its times are not moved.
import { appendFileSync } from "node:fs";
import { setWarningHandler } from "../../src/index.js";

type Input = Record<string, unknown>;
type Call = (input: Input, opts: Record<string, unknown>) => unknown;

/** The keys of an input that hold data (their numbers are scaled or moved); other numbers are parameters */
const DATA_KEYS = new Set(["x", "y", "z", "x1", "x2", "x3", "x4", "X", "Y", "raw", "values", "data", "newdata", "obs", "sample", "xy", "m", "mat", "matrix", "rows", "a", "at", "vec", "newx", "xout", "xnew", "knots", "points", "fitted", "forecast", "test"]);
/**
 * Functions left out, with the reason: their answers are not covariant by design (or by R's design, kept), so a rule
 * found at moderate sizes would be a coincidence. "translation" leaves out only the check under a common part.
 */
const LEFT_OUT: Record<string, { kind?: "translation" | "scale"; reason: string }> = {
  tabulate: { reason: "counts of whole values" },
  // absolute by design, as R's (experiments/scalesilent-classes.txt, F)
  hessian: { kind: "scale", reason: "a fixed function at a scaled point; numDeriv's steps absolute or relative" },
  jacobian: { kind: "scale", reason: "numDeriv's eps 1e-10 absolute" },
  nlm: { kind: "scale", reason: "gradtol, steptol, typsize and fscale absolute" },
  alias: { kind: "scale", reason: "values below 1e-12 set to 0, as R's" },
  "bal.tab": { kind: "scale", reason: "cobalt's absolute threshold sqrt(eps) on SDs" },
  ...Object.fromEntries(["SSlogis", "SSasymp", "SSasympOff", "SSasympOrig", "SSgompertz", "SSweibull", "SSmicmen", "SSbiexp", "SSfpl", "SSfol"]
    .map((fn) => [fn, { kind: "scale" as const, reason: "a self-start model at fixed parameters" }])),
  // objects given whole, whose numbers the audit does not know to scale
  backSpline: { kind: "scale", reason: "a spline object (knots scaled, values and derivatives not)" },
  KalmanLike: { kind: "scale", reason: "the model's h, V, P and a" },
  KalmanSmooth: { kind: "scale", reason: "the model's h, V, P and a" },
  KalmanRun: { kind: "scale", reason: "the model's h, V, P and a" },
  KalmanForecast: { kind: "scale", reason: "the model's h, V, P and a" },
  "classIntervals.bclust": { reason: "classInt's jitter rounds to decimal digits" },
  hist: { kind: "translation", reason: "R's pretty breaks take their unit from the size of the values" },
  pretty: { kind: "translation", reason: "R's pretty takes its unit from the size of the values" },
  cut: { kind: "translation", reason: "breaks by number: R's pretty" },
  // equivalence bounds and start values in the units of the data whose meaning (location or difference) depends on
  // the design; aliasing of an interaction by lm's rank tolerance (as R's)
  t_TOST: { kind: "translation", reason: "equivalence bounds" },
  wilcox_TOST: { kind: "translation", reason: "equivalence bounds" },
  tost: { kind: "translation", reason: "equivalence bounds" },
  mle: { kind: "translation", reason: "start values" },
  "summary.mle": { kind: "translation", reason: "start values" },
  "confint.mle": { kind: "translation", reason: "start values" },
  "profile.mle": { kind: "translation", reason: "start values" },
  johnson_neyman: { kind: "translation", reason: "an interaction of moved columns is aliased by lm's rank tolerance, as R's" },
};
/** Vectors not moved by the translation check: survival times (R's and rStats.js's timefix ties times within a relative
 * 1e-8, so moving them changes the ties, as in R) and variances (VARIANCE_DATA) */
const NOT_MOVED = /^(time|times|futime|time1|time2|start|stop|tstart|tstop|entry|exit|vi|variances?)$/i;
/** Columns of a data frame (or keys of an object of data) that are not data: groups, weights, counts, events, ids */
const NOT_DATA = /^(dim|dims|dimnames|nr|nc|g|g\d|group|groups|grp|id|subject|subj|cluster|strata|stratum|block|blocks|w|wt|wts|weights?|priorWeights|count|counts|freq|n|size|sizes|event|events|status|d|delta|censor|cens|dead|trt|treat|treatment|tr|f|fac|factor|level|levels|batch|site|study|item|rater|time2|start|stop|codes|k|nrow|ncol|seed|rseed)$/i;
const NUMBER = /^[-+]?(\d|\.\d|Inf$)/;
/** Options (R's names) in the units of the data: locations move with it, widths are scaled with it */
const LOCATION_OPTS = new Set(["breaks", "vec", "fixedBreaks", "range.x", "rangeX", "center", "centers", "mu", "from", "to", "at", "lower", "upper", "cut", "cutoff", "lim", "xlim", "ylim", "median", "location", "m0", "left", "right", "lsl", "usl", "target", "LSL", "USL", "spec.limits", "xcenter", "ycenter", "xmin", "xmax", "newmods"]);
// (not "h": it is a horizon, a count, in the forecasting functions)
const WIDTH_OPTS = new Set(["bw", "width", "binwidth", "delta", "sd_m", "std.dev", "eqb", "low_eqbound", "high_eqbound"]);
/** Options in the units of the data squared (a variance, a covariance matrix): scaled by the square, not moved */
const VARIANCE_OPTS = new Set(["sigma2", "cov"]);
/** Columns of the data that are variances (meta-analysis' vi): scaled by the square of the scale, not moved */
const VARIANCE_DATA = /^(vi|variances?)$/i;
/** The options with f applied to their numbers in the units of the data (widths and variances only when scaling) */
function mapOpts(opts: Record<string, unknown>, f: (v: number) => number, scaling: boolean): Record<string, unknown> {
  const mapWith = (g: (v: number) => number) => {
    const map = (v: unknown): unknown => (Array.isArray(v) ? v.map(map)
      : v !== null && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, t]) => [k, NOT_DATA.test(k) ? t : map(t)]))
        : isNumberToken(v) && Number.isFinite(toNumber(v)) ? toToken(g(toNumber(v)), v) : v);
    return map;
  };
  const map = mapWith(f), mapSquared = mapWith((v) => f(f(v)));
  // equivalence bounds given as standardised differences (TOSTER's eqbound_type "SMD") do not scale
  const smd = opts.eqbound_type === "SMD";
  return Object.fromEntries(Object.entries(opts).map(([k, v]) => [k,
    LOCATION_OPTS.has(k) || (scaling && WIDTH_OPTS.has(k) && !(smd && /eqb/.test(k))) ? map(v) : scaling && VARIANCE_OPTS.has(k) ? mapSquared(v) : v]));
}
/** Why a case is not scaled: an option whose units depend on the design (start values, a Box-Cox lambda), or undefined */
function scaleSkip(input: Input, opts: Record<string, unknown>): string | undefined {
  const given = (v: unknown): boolean => v !== undefined && v !== null && v !== "NULL" && !(Array.isArray(v) && v.length === 0);
  for (const k of ["init", "start"]) if (given(opts[k])) return `${k} given`;
  // Box-Cox (x^λ - 1)/λ is not scale covariant for λ ≠ 0; forecast.Arima's "seasonal" fit has λ 0.5
  const lambda = opts.lambda ?? input.lambda;
  if (given(lambda) && toNumber(lambda) !== 1 && toNumber(lambda) !== 0) return "a Box-Cox lambda";
  if (input.fit === "seasonal") return "a fit with a Box-Cox lambda";
  return undefined;
}

const isNumberToken = (v: unknown): boolean => typeof v === "number" || (typeof v === "string" && (NUMBER.test(v) || v === "NA" || v === "NaN"));
const toNumber = (v: unknown): number => (typeof v === "number" ? v : v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const toToken = (v: number, like: unknown): unknown => {
  if (typeof like === "number") return v;
  if (Number.isNaN(v)) return like === "NA" ? "NA" : "NaN";
  return v === Infinity ? "Inf" : v === -Infinity ? "-Inf" : String(v);
};

/** Whether an array is a numeric vector (numbers or R's number strings, one finite at least) */
function numericVector(a: unknown[]): boolean {
  return a.length > 0 && a.every(isNumberToken) && a.some((v) => Number.isFinite(toNumber(v)));
}

/** The input with f applied to every number of its data (recursively through arrays and data frames) */
function mapData(input: Input, f: (v: number) => number): { input: Input; touched: number } {
  let touched = 0;
  // (a variance in the data, VARIANCE_DATA, goes as the square)
  const walk = (v: unknown, data: boolean, squared = false): unknown => {
    const g = squared ? (t: number) => f(f(t)) : f;
    if (Array.isArray(v)) {
      if (data && numericVector(v)) {
        touched++;
        return v.map((t) => (Number.isFinite(toNumber(t)) ? toToken(g(toNumber(t)), t) : t));
      }
      return v.map((t) => walk(t, data, squared));
    }
    if (v !== null && typeof v === "object") {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, t]) => [k, walk(t, data && !NOT_DATA.test(k), VARIANCE_DATA.test(k))]));
    }
    if (data && typeof v === "number" && Number.isFinite(v)) {
      touched++;
      return g(v);
    }
    return v;
  };
  const out: Input = {};
  for (const [k, v] of Object.entries(input)) out[k] = DATA_KEYS.has(k) ? walk(v, true) : v;
  return { input: out, touched };
}

/** The input with f applied to each numeric vector of its data (as numbers; tokens kept for NA) */
function mapVectors(input: Input, f: (vec: number[]) => number[], skip?: RegExp): { input: Input } {
  const walk = (v: unknown, data: boolean, name = ""): unknown => {
    if (Array.isArray(v)) {
      if (data && numericVector(v) && !(skip?.test(name) ?? false)) {
        const out = f(v.map(toNumber));
        return v.map((t, i) => (Number.isFinite(toNumber(t)) ? toToken(out[i]!, t) : t));
      }
      return v.map((t) => walk(t, data));
    }
    if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, t]) => [k, walk(t, data && !NOT_DATA.test(k), k)]));
    return v;
  };
  const out: Input = {};
  for (const [k, v] of Object.entries(input)) out[k] = DATA_KEYS.has(k) ? walk(v, true, k) : v;
  return { input: out };
}

/** The largest and the smallest nonzero |number| of the data of an input */
function dataRange(input: Input): { max: number; min: number } {
  let max = 0, min = Infinity;
  mapData(input, (v) => {
    const a = Math.abs(v);
    if (a > max) max = a;
    if (a > 0 && a < min) min = a;
    return v;
  });
  return { max, min };
}

/** The numbers of an answer, by path (strings, booleans and warnings left out) */
function flatten(v: unknown, path = "", out: Map<string, number> = new Map()): Map<string, number> {
  if (typeof v === "number") out.set(path, v);
  else if (typeof v === "string" && /^[-+]?(\d|\.\d|Inf$)|^NaN$/.test(v)) out.set(path, toNumber(v));
  else if (Array.isArray(v)) v.forEach((t, i) => flatten(t, `${path}[${i}]`, out));
  else if (v !== null && typeof v === "object") {
    for (const [k, t] of Object.entries(v as Record<string, unknown>)) if (k !== "warnings" && k !== "warning") flatten(t, path ? `${path}.${k}` : k, out);
  }
  return out;
}

type Answer = { ok: true; values: Map<string, number>; warnings: string[] } | { ok: false; error: string };
/** The warnings of the running call (the audit's handler collects them) */
let collected: string[] = [];
/** The messages of a result's own `warnings` field (strings, or objects with a message) */
function ownWarnings(r: unknown): string[] {
  const w = r !== null && typeof r === "object" ? (r as Record<string, unknown>).warnings ?? (r as Record<string, unknown>).warning : undefined;
  const list = Array.isArray(w) ? w : typeof w === "string" ? [w] : [];
  return list.map((t) => (typeof t === "string" ? t : String((t as { message?: unknown })?.message ?? JSON.stringify(t))));
}
function answer(call: Call, input: Input, opts: Record<string, unknown>): Answer {
  collected = [];
  try {
    const r = call(input, opts);
    return { ok: true, values: flatten(r), warnings: [...new Set([...collected, ...ownWarnings(r)])] };
  } catch (e) {
    return { ok: false, error: String((e as Error)?.message ?? e).slice(0, 200) };
  }
}

const close = (a: number, b: number, tol: number): boolean => a === b || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b));
const MAX = 1.7976931348623157e308;
const TINY = 2.2250738585072014e-308;

type ScaleRule = { kind: "power"; p: number } | { kind: "log"; q: number };
/** The rule a number follows over moderate scales 2^e (each e with its value), or undefined */
function scaleRule(v0: number, at: readonly (readonly [number, number])[]): ScaleRule | undefined {
  if (!Number.isFinite(v0) || v0 === 0 || at.some(([, v]) => !Number.isFinite(v))) return undefined;
  for (const p of [0, 1, -1, 2, -2, 3, -3]) {
    if (at.every(([e, v]) => close(v, v0 * 2 ** (e * p), 1e-9))) return { kind: "power", p };
  }
  const qs = at.map(([e, v]) => (v - v0) / (e * Math.LN2));
  if (qs[0] !== 0 && qs.every((q) => close(q, qs[0]!, 1e-8))) return { kind: "log", q: qs[0]! };
  return undefined;
}
/** The moderate scales that decide a rule: both ways and farther, so that a saturated number (a probability of 1, a
 * label) is not taken for an invariant one */
const MODERATE = [5, 10, -5, -10, 20];

/** Whether v is what the rule predicts for the base value v0 at the scale 2^e; the problem, or undefined */
function scaleProblem(rule: ScaleRule, v0: number, e: number, v: number): string | undefined {
  if (rule.kind === "log") {
    const expected = v0 + rule.q * e * Math.LN2;
    return close(v, expected, 1e-6) ? undefined : `expected ${expected}`;
  }
  const log2 = Math.log2(Math.abs(v0)) + e * rule.p;
  const sign = Math.sign(v0);
  if (log2 >= 1024) return v === sign * Infinity || Math.abs(v) >= MAX / 2 ? undefined : `expected ${sign > 0 ? "" : "-"}Infinity (overflow)`;
  if (log2 < -1075) return v === 0 || Math.abs(v) <= TINY ? undefined : "expected 0 (underflow)";
  const expected = v0 * 2 ** Math.round(e * rule.p) * 2 ** (e * rule.p - Math.round(e * rule.p));
  const exact = sign * 2 ** log2;
  const target = Number.isFinite(expected) && expected !== 0 ? expected : exact;
  const tol = Math.abs(target) < TINY ? 1e-3 : 1e-6;
  return close(v, target, tol) ? undefined : `expected ${target}`;
}

export interface MetamorphicOptions {
  /** The most cases of one function audited (spread over its cases) */
  perFunction: number;
  /** Only one of the two checks (FUZZ_METAMORPHIC_KIND) */
  kind?: "scale" | "translation";
}

/**
 * Audits the cases of an experiment (see the head of this file); the findings go to `file` as JSON lines. Returns the
 * number of cases audited per function.
 */
export function metamorphicAudit(experiment: string, cases: readonly { fn: string; input: Input; opts: Record<string, unknown>; axes?: string[] }[],
  callOf: (fn: string) => { call: Call; opts: (o: Record<string, unknown>) => Record<string, unknown> } | undefined, file: string, options: MetamorphicOptions): Record<string, number> {
  setWarningHandler((message) => { collected.push(message); });
  const byFn = new Map<string, number[]>();
  cases.forEach((c, i) => {
    if ((c.axes ?? []).includes("largeN")) return;
    byFn.set(c.fn, [...(byFn.get(c.fn) ?? []), i]);
  });
  const counts: Record<string, number> = {};
  const kind = options.kind;
  const write = (o: Record<string, unknown>): void => appendFileSync(file, JSON.stringify({ experiment, ...o }) + "\n");
  for (const [fn, all] of byFn) {
    const f = callOf(fn);
    if (f === undefined || (LEFT_OUT[fn] !== undefined && LEFT_OUT[fn]!.kind === undefined)) continue;
    const translate = LEFT_OUT[fn]?.kind !== "translation";
    const scaled = LEFT_OUT[fn]?.kind !== "scale";
    const step = Math.max(1, all.length / options.perFunction);
    const picked = [...new Set(Array.from({ length: Math.min(all.length, options.perFunction) }, (_, j) => all[Math.floor(j * step)]!))];
    for (const i of picked) {
      const c = cases[i]!;
      const opts = f.opts(c.opts);
      const optsAt = (g: (v: number) => number, scaling: boolean): Record<string, unknown> => f.opts(mapOpts(c.opts, g, scaling));
      counts[fn] = (counts[fn] ?? 0) + 1;
      const t0 = performance.now();
      // FUZZ_METAMORPHIC_TRACE: a line before each case, so that a case that never returns (or exhausts the memory) is known
      if (process.env.FUZZ_METAMORPHIC_TRACE) write({ fn, index: i, kind: "start" });
      const base = answer(f.call, c.input, opts);
      if (!base.ok) continue;
      // ---- scale
      // lost: a number of the input left the range of doubles (or became subnormal) when scaled: a variance goes as the
      // square of the scale, so 2^±600 can take it out where the data stay in; the input is then not the scaled one
      const at = (e: number): { a: Answer; touched: number; lost: boolean } => {
        let lost = false;
        const g = (v: number): number => {
          const r = v * 2 ** e;
          if (!Number.isFinite(r) || (v !== 0 && Math.abs(r) < TINY)) lost = true;
          return r;
        };
        const m = mapData(c.input, g);
        const o = optsAt(g, true);
        return { a: m.touched === 0 ? base : lost ? { ok: false, error: "lost" } : answer(f.call, m.input, o), touched: m.touched, lost };
      };
      // data given as (raw + shift) * scale (the edge experiments) do not scale with raw
      if ("shift" in c.input && "scale" in c.input && "raw" in c.input) continue;
      if (kind !== "translation" && scaled && scaleSkip(c.input, c.opts) === undefined) {
      const s1 = at(5);
      if (s1.touched === 0) continue;
      const moderate = [s1, ...MODERATE.slice(1).map((e) => at(e))];
      if (moderate.every((m) => m.a.ok)) {
        const rules = new Map<string, ScaleRule>();
        for (const [k, v0] of base.values) {
          const r = scaleRule(v0, moderate.map((m, j) => [MODERATE[j]!, (m.a as { values: Map<string, number> }).values.get(k) ?? NaN] as const));
          if (r !== undefined) rules.set(k, r);
        }
        if (rules.size > 0) {
          // the data taken near the ends of the range of doubles (largest near 2^1000, smallest nonzero near 2^-1000),
          // not past them: data already near 1e300 are not scaled up again
          const { max, min } = dataRange(c.input);
          // base data already beyond 2^±900 (the 1.35.1 axis near 1e±300): the base answer is the doubtful one, and those
          // were compared with R in 1.35.1 (experiments/scalesilent-log.md 3)
          const edge = max > 2 ** 900 || min < 2 ** -900;
          // FUZZ_METAMORPHIC_LIMIT (default 1000): the data's ends taken to 2^±limit; 500 keeps squares, 250 fourth
          // powers in the range, which tells a sum of squares leaving it from other causes (experiments/scalesilent-log.md)
          const limit = Number(process.env.FUZZ_METAMORPHIC_LIMIT ?? 1000);
          const up = Math.min(600, Math.floor(limit - Math.log2(max))), down = Math.max(-600, Math.ceil(-limit - Math.log2(min)));
          for (const e of edge ? [] : [up, down].filter((v) => Math.abs(v) >= 100)) {
            const sx = at(e);
            if (sx.lost) continue;
            const x = sx.a;
            if (!x.ok) { write({ fn, index: i, kind: "scale", e, error: x.error, rules: rules.size, opts: c.opts }); continue; }
            const bad: string[] = [];
            for (const [k, r] of rules) {
              const v = x.values.get(k);
              const p = v === undefined ? "missing" : scaleProblem(r, base.values.get(k)!, e, v);
              if (p !== undefined) bad.push(`${k} (${r.kind === "power" ? `s^${r.p}` : `log ${r.q.toPrecision(4)}`}): base ${base.values.get(k)}, got ${v}, ${p}`);
            }
            // a warning the base answer did not give: the finding is not silent (experiments/scalesilent-log.md, Fw)
            const warned = x.warnings.filter((w) => !(base as { warnings: string[] }).warnings.includes(w));
            if (bad.length > 0) write({ fn, index: i, kind: "scale", e, bad: bad.slice(0, 6), nBad: bad.length, rules: rules.size, ...(warned.length > 0 ? { warned: warned.slice(0, 2) } : {}), opts: c.opts });
          }
        }
      }
      }
      // ---- translation: each vector of the data in its own unit u (the power of 2 at its range), rounded to the grid
      // u 2^-10 (the base answer is taken on them too), moved by 16 u, 256 u and -4096 u to find each number's rule
      // v0 + A k, and by 2^20 u to check it: every vector keeps a spread of 2^-20 of its values whatever its size (above
      // lm's rank tolerance, 1e-7, which at 2^-24 drops a covariate as R's does), and a careless sum of squares loses 4 digits
      if (!translate || kind === "scale") continue;
      const unitOf = (vec: number[]): number => {
        const f2 = vec.filter((v) => Number.isFinite(v));
        if (f2.length === 0) return NaN;
        const r = Math.max(...f2) - Math.min(...f2);
        const m = Math.max(...f2.map(Math.abs));
        return r > 0 ? 2 ** Math.floor(Math.log2(r)) : m > 0 ? 2 ** Math.floor(Math.log2(m)) : 1;
      };
      const g = mapVectors(c.input, (vec) => { const u = unitOf(vec); return Number.isFinite(u) && u < 2 ** 950 && u > 2 ** -900 ? vec.map((v) => Math.round(v / u * 1024) / 1024 * u) : vec; });
      const gOpts = mapOpts(c.opts, (v) => v, false);
      const g0 = answer(f.call, g.input, f.opts(gOpts));
      let uMin = Infinity, inexact = false;
      mapVectors(g.input, (vec) => {
        const u = unitOf(vec);
        if (u < uMin) uMin = u;
        // values more than 2^40 units from 0 (a common part already, the 1.35.1 axis): the grid u 2^-10 and the move by
        // 2^20 u no longer fit in 53 bits, so the moved data would not be exact
        if (Number.isFinite(u) && vec.some((v) => Math.abs(v) > 2 ** 40 * u || Math.abs(v) > 2 ** 450)) inexact = true;
        return vec;
      });
      if (g0.ok && Number.isFinite(uMin) && !inexact) {
        // (options in the units of the data move with the first vector's unit: they are left out instead)
        const moved = (k: number): Answer => answer(f.call, mapVectors(g.input, (vec) => { const u = unitOf(vec); return Number.isFinite(u) && u < 2 ** 950 && u > 2 ** -900 ? vec.map((v) => v + k * u) : vec; }, NOT_MOVED).input, f.opts(gOpts));
        // the rule from four moves, the farthest 2^16: a number that curves with the move (a variance of an intercept,
        // which grows as the move squared) shows it there, before the check at 2^20
        const ks = [16, 256, -4096, 65536];
        const at = ks.map(moved);
        if (at.every((a) => a.ok)) {
          const rules = new Map<string, number>();
          for (const [key, v0] of g0.values) {
            const vs = at.map((a) => (a as { values: Map<string, number> }).values.get(key));
            if (!Number.isFinite(v0) || vs.some((v) => v === undefined || !Number.isFinite(v))) continue;
            const As = vs.map((v, j) => (v! - v0) / ks[j]!);
            const A = As[3]!;
            if (Math.abs(A) <= 1e-12 * Math.abs(v0) || vs.every((v) => v === v0)) { if (vs.every((v) => close(v!, v0, 1e-9) || Math.abs(v! - v0) <= 1e-9 * uMin)) rules.set(key, 0); continue; }
            if (As.every((t) => close(t, A, 1e-6))) rules.set(key, A);
          }
          if (rules.size > 0) {
            const kE = 2 ** 20;
            const x = moved(kE);
            if (!x.ok) write({ fn, index: i, kind: "translation", error: x.error, rules: rules.size, opts: c.opts });
            else {
              const bad: string[] = [], minor: string[] = [];
              for (const [key, A] of rules) {
                const v0 = g0.values.get(key)!, v = x.values.get(key);
                if (v === undefined) { bad.push(`${key}: missing`); continue; }
                const err = Math.abs(v - (v0 + A * kE));
                // the last bits of the moved data (2^-28 of the shift) and of the smallest unit are not an error
                const floor = 8 * 2 ** -28 * Math.abs(A * kE) + 1e-6 * uMin;
                const line = `${key} (A ${A.toPrecision(4)}): base ${v0}, got ${v}, error ${err.toPrecision(3)} (relative ${(err / Math.max(Math.abs(v0), 1e-300)).toPrecision(3)})`;
                const size = Math.max(Math.abs(v0), Math.abs(v0 + A * kE));
                if (err > floor + 1e-6 * size) bad.push(line);
                else if (err > floor + 1e-9 * size) minor.push(line);
              }
              if (bad.length > 0 || minor.length > 0) write({ fn, index: i, kind: "translation", bad: bad.slice(0, 6), nBad: bad.length, minor: minor.slice(0, 3), nMinor: minor.length, rules: rules.size, opts: c.opts });
            }
          }
        }
      }
      const ms = performance.now() - t0;
      if (ms > 20000) write({ fn, index: i, kind: "slow", ms: Math.round(ms) });
    }
  }
  return counts;
}
