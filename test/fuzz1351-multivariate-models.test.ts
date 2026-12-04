// lda, ldaPredict, manovaSummary and kmeans of /multivariate on covering arrays of their options and the input axes
// (1.35.1 P2e, briefs/check-1.35.1.ja.md; experiments/fuzz1351-multivariate-models.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-models.json). The comparison is normwise (FuzzCall.normTol: each
// field within 1e-10 of its largest absolute value). kmeans draws its starts from R's stream seeded as in the experiment
// (setSeed).
import { describe, expect, it } from "vitest";
import { kmeans, lda, ldaPredict, manova, manovaSummary, type LdaOptions } from "../src/entries/multivariate.js";
import { setSeed } from "../src/index.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-models";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-10;

const matOf = (i: In, k = "x", n = "nrow"): number[][] => rows(i[k], nums(i[n])[0]!);
const labels = (v: unknown): string[] => [v].flat().map(String);
/** A recorded option: a vector given as { values }, a matrix by rows */
const unwrap = (v: unknown): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) && "values" in v ? nums((v as { values: unknown }).values) : v);

/** lda's options from the record (strings kept: camelOptions reads them as numbers) */
function ldaOptions(c: FuzzCase["opts"]): Opts {
  const o = camelOptions(c) as Opts;
  if (c.groupLevels !== undefined) o.groupLevels = labels(c.groupLevels);
  if (c.xNames !== undefined) o.xNames = labels(c.xNames);
  if (c.prior !== undefined) o.prior = nums(c.prior);
  return o;
}

// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};

const CALLS: Record<string, FuzzCall> = {
  lda: {
    call: (i) => {
      const o = ldaOptions(raw);
      if (o.CV === true) {
        const r = lda(matOf(i), labels(i.g), { ...(o as LdaOptions), CV: true });
        return { class: r.class, posterior: r.posterior.values.flat(), warnings: r.warnings };
      }
      const f = lda(matOf(i), labels(i.g), o);
      return {
        prior: f.prior, counts: f.counts, means: f.means.values.flat(), scaling: f.scaling.values.flat(), scol: f.scaling.values[0]?.length ?? 0,
        svd: f.svd, N: f.N, lev: f.lev, warnings: f.warnings,
      };
    },
    normTol: TOL,
  },
  "predict.lda": {
    call: (i, o) => {
      const f = lda(matOf(i), labels(i.g));
      const nd = unwrap(o.newdata);
      const p = nums(nd).length > 0 ? nums(nd) : undefined;
      const ncol = nums(i.x).length / nums(i.nrow)[0]!;
      const pr = ldaPredict(f, {
        ...(o.method === undefined ? {} : { method: raw.method }), ...(o.dimen === undefined ? {} : { dimen: o.dimen }),
        ...(o.prior === undefined ? {} : { prior: nums(raw.prior) }), ...(p === undefined ? {} : { newdata: rows(p, p.length / ncol) }),
      } as Opts);
      return { class: pr.class, posterior: pr.posterior.values.flat(), x: pr.x.values.flat(), xcol: pr.x.values[0]?.length ?? 0, warnings: f.warnings };
    },
    normTol: TOL,
  },
  "summary.manova": {
    call: (i, o) => {
      const d = i.data as Record<string, unknown>;
      const data: Record<string, unknown[]> = {};
      for (const [k, v] of Object.entries(d)) data[k] = k === "g" ? labels(v) : nums(v);
      const s = manovaSummary(manova(String(i.formula), data as Opts), o as Opts);
      const out: Fields = { Eigenvalues: s.Eigenvalues.values.flat(), warnings: s.warnings };
      for (const t of ["Pillai", "Wilks", "Hotelling-Lawley", "Roy"] as const) {
        out[t] = s[t].values.flat();
        out[`${t}.rows`] = s[t].rows;
      }
      return out;
    },
    normTol: TOL,
  },
  kmeans: {
    call: (i, o) => {
      const cen = i.centers as unknown;
      const centers = typeof cen === "object" && cen !== null && !Array.isArray(cen) ? matOf(cen as In, "values") : nums(cen)[0]!;
      setSeed(nums(i.seed)[0]!);
      const f = kmeans(matOf(i), centers, { ...(o as Opts), ...(raw.algorithm === undefined ? {} : { algorithm: raw.algorithm }) });
      return {
        cluster: f.cluster, centers: f.centers.values.flat(), totss: f.totss, withinss: f.withinss, "tot.withinss": f.totWithinss,
        betweenss: f.betweenss, size: f.size, iter: f.iter, ifault: f.ifault === null ? [] : f.ifault, warnings: f.warnings,
      };
    },
    normTol: TOL,
  },
};
/** The sign that makes a column's largest absolute element positive (rStats.js's lda) */
const signMax = (col: number[]): number => {
  let best = 0;
  for (const v of col) if (Math.abs(v) > Math.abs(best)) best = v;
  return best < 0 ? -1 : 1;
};
/**
 * R's record as compared: lda's scaling columns turned as rStats.js turns its own (the largest absolute element
 * positive; NEW-mv-12, design: R's signs are its SVD's), predict.lda's discriminant scores turned to agree with
 * rStats.js's column by column (the record has no scaling to orient them by)
 */
function prepare(c: FuzzCase): FuzzCase["r"] {
  if (c.r.value === undefined) return c.r;
  const v = { ...(c.r.value as Fields) };
  if (c.fn === "lda" && v.scaling !== undefined) {
    const m = rows(v.scaling, nums(v.scaling).length / nums(v.scol)[0]!);
    const s = m[0]!.map((_, j) => signMax(m.map((r) => r[j]!)));
    v.scaling = m.map((r) => r.map((x, j) => x * s[j]!)).flat().map(String);
  }
  if (c.fn === "predict.lda" && v.x !== undefined) {
    let j: Fields | undefined;
    try {
      j = CALLS["predict.lda"]!.call(c.input, camelOptions(c.opts)) as Fields;
    } catch {
      j = undefined;
    }
    const k = nums(v.xcol)[0]!;
    const a = j === undefined || k === 0 ? [] : rows(j.x, nums(j.x).length / k), b = k === 0 ? [] : rows(v.x, nums(v.x).length / k);
    if (a.length === b.length && b.length > 0 && (a[0]?.length ?? 0) === k) {
      const s = b[0]!.map((_, q) => (a.reduce((t, r, i) => t + r[q]! * b[i]![q]!, 0) < 0 ? -1 : 1));
      v.x = b.map((r) => r.map((x, q) => x * s[q]!)).flat().map(String);
    }
  }
  return { ...c.r, value: v };
}
// each call sees its case's raw options (prepareR runs on the case just before the call)
for (const fn of Object.keys(CALLS)) {
  CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return prepare(c); } };
}

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
/** rStats.js's fields of a case as compared (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields;
  } catch {
    return undefined;
  }
}
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/** rStats.js agrees with R's record (as compared) on these fields within tol normwise */
function within(c: FuzzCase, fields: string[], tol: number): boolean {
  const j = js(c);
  const r = prepare(c).value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  return fields.every((f) => {
    const a = nums(j[f]), b = nums(r[f]);
    const scale = Math.max(0, ...b.filter(Number.isFinite).map(Math.abs));
    return a.length === b.length && a.every((x, k) => Math.abs(x - b[k]!) <= tol * scale);
  });
}
const rNonFinite = (c: FuzzCase, fields: string[]): boolean => fields.some((f) => nums(rv(c)[f]).some((x) => !Number.isFinite(x)));

const KNOWN: KnownFuzz[] = [
  {
    fn: "lda",
    when: (c) => Number(c.opts.tol) < 0 && /'tol' must be a non-negative finite number/.test(thrownBy(c)),
    reason: "D0401: a negative tol of lda is an error; R takes it",
  },
  {
    fn: "predict.lda",
    when: (c) => Number(c.opts.dimen) < 1 && /dimen must be between 1/.test(thrownBy(c)),
    reason: "D0401: ldaPredict's dimen below 1 is an error; R returns scores of no columns",
  },
  ...(["lda", "predict.lda", "summary.manova"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleHuge") && /^(rank = 0: variables are numerically constant|NA\/NaN\/Inf in foreign function call \(arg 1\))$/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "NEW-mv-9 (r-fails): data near 1e300 (or 1e308 with an offset): R's sums of squares overflow, and lda stops (\"rank = 0: variables are numerically constant\") or manova's QR does (\"NA/NaN/Inf in foreign function call (arg 1)\"); rStats.js scales the columns first",
  })),
  {
    fn: "kmeans",
    when: (c) => scaled(c) && js(c) !== undefined && (c.r.error === "empty cluster: try a better set of initial centers" ||
      rNonFinite(c, ["centers", "withinss", "betweenss", "tot.withinss"]) || (c.r.warnings ?? []).includes("empty cluster: try a better set of initial centers")),
    reason: "NEW-mv-10 (r-fails, D0684's kind): kmeans at 1e300 or 1e-300: R's squared distances overflow to Inf or underflow to 0, so its clusters empty (\"empty cluster: try a better set of initial centers\", an error with Hartigan-Wong), its centres NaN and its sums Inf or NaN; rStats.js's distances keep their scale",
  },
  {
    fn: "kmeans",
    when: (c) => {
      const j = js(c);
      if (j === undefined || !(Number(c.opts.nstart) >= 2)) return false;
      const a = nums(j.cluster), b = nums(rv(c).cluster);
      const map = new Map<number, number>();
      if (a.length !== b.length || !b.every((x, i) => (map.get(x) ?? (map.set(x, a[i]!), a[i]!)) === a[i])) return false;
      const sa = nums(j.withinss), sb = nums(rv(c).withinss);
      return [...map].every(([r, s]) => Math.abs(sa[s - 1]! - sb[r - 1]!) <= 1e-12 * Math.max(1, Math.abs(sb[r - 1]!)));
    },
    reason: "NEW-mv-13 (ties): kmeans with nstart >= 2 whose starts reach the same partition: their sums differ in the last bits (165.55555555555551 against ...554), R and rStats.js keep different starts, and the cluster numbers are permuted (the same clusters, centres and sums)",
  },
  {
    fn: "summary.manova",
    when: (c) => has(c, "offset") && c.opts.intercept === true && [rv(c)["Pillai.rows"]].flat()[0] === "(Intercept)" && js(c) !== undefined,
    reason: "NEW-mv-14 (r-bug): the intercept row of summary.manova on an offset of 1e8: its root is about 1e12 and R's loses it to rounding (Pillai 0.9951 where the exact value is 0.9999999999991971, Wilks' F 8.675e12 against 8.718e12; experiments/check1351-p2e-manova-exact1, rational arithmetic); rStats.js's agree with the exact ones to 1e-10",
  },
  {
    fn: "predict.lda",
    when: (c) => has(c, "offset") && within(c, ["posterior", "x"], 1e-6),
    reason: "NEW-mv-6 (ill-conditioned): data on an offset of 1e8 with a spread of a few units: centring leaves about 1e-8 relative rounding, and the posteriors and scores agree with R's to that",
  },
];

describe("lda, ldaPredict, manovaSummary and kmeans on covering arrays against R (fuzz1351-multivariate-models)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
