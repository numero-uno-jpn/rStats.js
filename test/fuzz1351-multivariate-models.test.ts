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
  "lda.formula": {
    call: (i, o) => {
      const d = i.data as Record<string, unknown>;
      const data = { g: labels(d.g), x1: nums(d.x1), x2: nums(d.x2) };
      const lv = raw.levels as Record<string, unknown> | undefined;
      const f = lda("g ~ x1 + x2", data as Opts, {
        ...(o.method === undefined ? {} : { method: raw.method }), ...(lv === undefined ? {} : { levels: { g: labels(lv.g) } }),
      } as Opts);
      return {
        prior: f.prior, counts: f.counts, means: f.means.values.flat(), scaling: f.scaling.values.flat(), scol: f.scaling.values[0]?.length ?? 0,
        svd: f.svd, N: f.N, lev: f.lev, warnings: f.warnings,
      };
    },
    normTol: TOL,
  },
  manova: {
    call: (i, o) => {
      const d = i.data as Record<string, unknown>;
      const data = { g: labels(d.g), y1: nums(d.y1), y2: nums(d.y2) };
      const fit = manova(String(i.formula), data as Opts, o as Opts);
      const s = manovaSummary(fit);
      return { Pillai: s.Pillai.values.flat(), "Pillai.rows": s.Pillai.rows, Eigenvalues: s.Eigenvalues.values.flat(), warnings: s.warnings };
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
  if ((c.fn === "lda" || c.fn === "lda.formula") && v.scaling !== undefined) {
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
    return a.length === b.length && a.every((x, k) => (Number.isNaN(x) && Number.isNaN(b[k]!)) || Math.abs(x - b[k]!) <= tol * scale);
  });
}
/** The rows, columns and groups of a case's data (lda's matrix x and g, or lda.formula's and manova's data frame) */
function shape(c: FuzzCase): [number, number, number] {
  if (c.input.x !== undefined) {
    const n = nums(c.input.nrow)[0]!;
    return [n, nums(c.input.x).length / n, new Set(labels(c.input.g)).size];
  }
  const d = c.input.data as Record<string, unknown>;
  const g = labels(d.g);
  return [g.length, Object.keys(d).length - 1, new Set(g).size];
}
/** The numeric fields of a function's record */
const fieldsOf = (c: FuzzCase): string[] => Object.keys(rv(c)).filter((k) => !/rows$|^lev$|^scol$|^N$/.test(k));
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
  ...(["lda", "predict.lda", "summary.manova", "manova"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleHuge") && /^(rank = 0: variables are numerically constant|NA\/NaN\/Inf in foreign function call \(arg 1\))$/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D1206 (NEW-mv-9, r-fails): data near 1e300 (or 1e308 with an offset): R's sums of squares overflow, and lda stops (\"rank = 0: variables are numerically constant\") or manova's QR does (\"NA/NaN/Inf in foreign function call (arg 1)\"); rStats.js scales the columns first",
  })),
  {
    fn: "kmeans",
    when: (c) => scaled(c) && js(c) !== undefined && (c.r.error === "empty cluster: try a better set of initial centers" ||
      rNonFinite(c, ["centers", "withinss", "betweenss", "tot.withinss"]) || (c.r.warnings ?? []).includes("empty cluster: try a better set of initial centers")),
    reason: "D1200 (NEW-mv-10, r-fails, D0684's kind): kmeans at 1e300 or 1e-300: R's squared distances overflow to Inf or underflow to 0, so its clusters empty (\"empty cluster: try a better set of initial centers\", an error with Hartigan-Wong), its centres NaN and its sums Inf or NaN; rStats.js's distances keep their scale",
  },
  {
    fn: "summary.manova",
    when: (c) => has(c, "offset") && c.opts.intercept === true && [rv(c)["Pillai.rows"]].flat()[0] === "(Intercept)" && js(c) !== undefined,
    reason: "D1208 (NEW-mv-14, r-bug): the intercept row of summary.manova on an offset of 1e8: its root is about 1e12 and R's loses it to rounding (Pillai 0.9951 where the exact value is 0.9999999999991971, Wilks' F 8.675e12 against 8.718e12; experiments/check1351-p2e-manova-exact1, rational arithmetic); rStats.js's agree with the exact ones to 1e-10",
  },
  {
    fn: "lda",
    when: (c) => c.opts.groupLevels !== undefined && [c.opts.groupLevels].flat().includes("z") && c.opts.prior !== undefined && nums(rv(c).prior).reduce((a, b) => a + b, 0) < 1 - 1e-9,
    reason: "D1209 (NEW-mv-29, r-bug): lda with a declared level that is empty and a prior for every level: R keeps the other levels' priors without renormalising them (0.3, 0.2) and a discriminant dimension too many (svd 7.67, 0.236 where the two-group fit has 9.66; experiments/check1351-p2g-ldaprior1); rStats.js renormalises the prior of the non-empty levels",
  },
  {
    fn: "lda",
    when: (c) => {
      const b = nums(rv(c).svd), a = nums(js(c)?.svd);
      return has(c, "offset") && b.length > a.length && a.length > 0 && b.slice(a.length).every((x) => x < 1e-7 * b[0]!);
    },
    reason: "D1207 (NEW-mv-6, ill-conditioned): data on an offset of 1e8 with a tol below the rounding (1e-10): R keeps a discriminant direction of singular value 7e-9 relative, rounding of a between-groups matrix of rank g - 1 (two groups, two svd); rStats.js keeps g - 1",
  },
  ...(["lda", "predict.lda", "lda.formula"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const [n, p, g] = shape(c);
      return n - g - (c.opts.CV === true ? 1 : 0) < p || (c.opts.CV === true && n - g <= p + 1);
    },
    reason: "D1210 (NEW-mv-30, ill-posed): no more within-groups degrees of freedom than variables (n - g < p, or n - g - 1 < p for a leave-one-out fit of CV): the within-groups covariance is singular or nearly so, and R's fits there (its collinearity warning, NaN posteriors of CV) and rStats.js's (\"appear to be constant within groups\") differ",
  })),
  ...(["lda.formula", "manova", "summary.manova"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "offset") && (within(c, fieldsOf(c), 1e-5) || (has(c, "smallN") && js(c) !== undefined && c.r.value !== undefined)),
    reason: "D1207 (NEW-mv-6, ill-conditioned): data on an offset of 1e8 with a spread of a few units: centring leaves about 1e-8 relative rounding, and the scalings, singular values and test statistics agree with R's to that (to 1e-5; with 4 to 6 rows the within-groups matrix is near singular and they agree less)",
  })),
  ...(["manova", "summary.manova"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^residuals have rank \d+ < \d+$/.test(thrownBy(c)) && /"(NA|NaN)"/.test(JSON.stringify(c.r.value ?? {})),
    reason: "D1208 (NEW-mv-28, ill-posed): a response whose residuals are at the rounding (constant within groups after the scaling): rStats.js stops (\"residuals have rank 1 < 2\", R's own message for its rank test), R's QR keeps the rank and returns NaN statistics",
  })),
  {
    fn: "predict.lda",
    when: (c) => {
      try {
        const sv = lda(matOf(c.input), labels(c.input.g)).svd;
        return sv.length >= 2 && Math.min(...sv) < 0.05 * Math.max(...sv) && within(c, ["posterior", "x"], 1e-8);
      } catch {
        return false;
      }
    },
    reason: "D1207 (NEW-mv-7, ill-posed): a discriminant direction of a singular value below 5 % of the largest (an outlier's group): its scores are determined only to about 1e-9 of their scale, and agree with R's to 1e-8",
  },
  ...(["manova", "summary.manova"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "offset") && has(c, "constant") && (/^residuals have rank \d+ < \d+$/.test(c.r.error ?? "") || nums(rv(c).Pillai).some((v) => v > 1)) && js(c) !== undefined,
    reason: "D1208 (NEW-mv-14, r-bug, the same rounding): a response constant within groups on an offset of 1e8: R's residual rank decision is at the rounding (manova-rank1: 3 of 35 decisions at 1e8 differ) and its statistics where it goes on are garbage (Pillai 1.0000000019 above 1, an F of -2.7e9 and NA p-values); rStats.js keeps the rank and the finite statistics",
  })),
  {
    fn: "predict.lda",
    when: (c) => has(c, "offset") && within(c, ["posterior", "x"], 1e-6),
    reason: "D1207 (NEW-mv-6, ill-conditioned): data on an offset of 1e8 with a spread of a few units: centring leaves about 1e-8 relative rounding, and the posteriors and scores agree with R's to that",
  },
];

describe("lda, ldaPredict, manovaSummary and kmeans on covering arrays against R (fuzz1351-multivariate-models)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
