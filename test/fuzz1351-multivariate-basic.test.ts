// dist, asDist, hclust, cutree, mahalanobis, covWt, cov2cor, princomp (with princompPredict and princompSummary),
// varimax, promax and cancor of /multivariate on covering arrays of their options and the input axes (1.35.1 P2d,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-multivariate-basic.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-basic.json).
//
// The comparison is normwise (FuzzCall.normTol of test/helpers/fuzz.ts: each field within 1e-12 of its largest
// absolute value; linear algebra, as the linalg area). princomp's loadings and scores and cancor's coefficients are
// unique up to the sign of each column: R's columns are turned as rStats.js turns its own (the largest absolute element
// of each loading positive; cancor's columns by the sign of their first nonzero element) before the comparison.
import { farValue, near } from "./helpers/farData.js";
import { describe, expect, it } from "vitest";
import {
  asDist, cancor, covWt, cov2cor, cutree, dist, hclust, mahalanobis, princomp, princompPredict, princompSummary, promax, varimax,
} from "../src/entries/multivariate.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-basic";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
const TOL = 1e-12;

const matOf = (i: In, k = "x", n = "nrow"): number[][] => rows(i[k], nums(i[n])[0]!);
const rowsOf = (v: unknown, nrow: number): number[][] => rows(v, nrow);
/** A recorded option: a vector given as { values }, a matrix by rows */
const unwrap = (v: unknown): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) && "values" in v ? nums((v as { values: unknown }).values) : v);

/** The sign that makes a column's largest absolute element positive (rStats.js's princomp) */
const signMax = (col: number[]): number => {
  let best = 0;
  for (const v of col) if (Math.abs(v) > Math.abs(best)) best = v;
  return best < 0 ? -1 : 1;
};
/** The sign of the first nonzero element of a column */
const signFirst = (col: number[]): number => Math.sign(col.find((v) => v !== 0) ?? 1);
const column = (m: number[][], j: number): number[] => m.map((r) => r[j]!);
const flipCols = (m: number[][], s: number[]): number[][] => m.map((r) => r.map((v, j) => v * s[j]!));

// sdev is compared as the variances sdev^2: an eigenvalue near 0 is known to eps ||C||, its square root only to
// sqrt(eps ||C||) (R 2.98e-8 where rStats.js has 0 for an exact 0 eigenvalue; the variances agree normwise)
const squares = (v: unknown): unknown => nums(v).map((s) => s * s);
function pcFields(fit: ReturnType<typeof princomp>): Record<string, unknown> {
  return {
    sdev: squares(fit.sdev), loadings: fit.loadings.flat(), center: fit.center, scale: fit.scale, "n.obs": fit.nObs,
    ...(fit.scores === undefined ? {} : { scores: fit.scores.flat() }), warnings: fit.warnings,
  };
}

/** A call with rStats.js's warnings as R's are recorded (each once, in order) */
function warned<T extends Record<string, unknown>>(f: () => T): T & { warnings: string[] } {
  const w: string[] = [];
  const previous = setWarningHandler((m) => {
    if (!w.includes(m)) w.push(m);
  });
  try {
    return { ...f(), warnings: w };
  } finally {
    setWarningHandler(previous);
  }
}

/** The labels of the experiment (camelOptions reads strings as numbers): R's row names r1, r2, ... where given */
const given = (n: number, prefix: string): string[] => Array.from({ length: n }, (_, k) => `${prefix}${k + 1}`);
const nrowOf = (i: In): number => nums(i.nrow)[0]!;

const CALLS: Record<string, FuzzCall> = {
  dist: {
    call: (i, o) => {
      const d = dist(matOf(i), { ...(o as Opts), ...(o.labels === undefined ? {} : { labels: given(nrowOf(i), "r") }) });
      return { values: d.values, diag: d.diag, upper: d.upper, labels: d.labels ?? [] };
    },
    normTol: TOL,
  },
  "as.dist": {
    call: (i, o) => {
      // R's matrix came from as.matrix(dist(...)): its dimnames are 1, 2, ... unless given (r1, r2, ...)
      const d = asDist(matOf(i, "m"), { ...(o as Opts), labels: given(nrowOf(i), o.labels === undefined ? "" : "r") });
      return { values: d.values, diag: d.diag, upper: d.upper, labels: d.labels ?? [] };
    },
    normTol: TOL,
  },
  hclust: {
    call: (i, o) => {
      const h = hclust(dist(matOf(i)), o as Opts);
      return { merge: h.merge.flat(), height: h.height, order: h.order };
    },
    normTol: TOL,
  },
  cutree: {
    call: (i, o) => {
      const r = cutree(hclust(dist(matOf(i))), o as Opts);
      const v = r.values;
      return Array.isArray(v[0]) ? { clusters: (v as number[][]).flat(), nrow: v.length } : { clusters: v as number[], nrow: v.length };
    },
    normTol: TOL,
  },
  mahalanobis: {
    call: (i, o) => ({ value: mahalanobis(matOf(i), nums(i.center), rows(i.cov, 2), o as Opts) }),
    normTol: TOL,
  },
  "cov.wt": {
    call: (i, o) => {
      const r = covWt(matOf(i), { ...(o as Opts), ...(o.wt === undefined ? {} : { wt: nums(o.wt) }), ...(Array.isArray(o.center) ? { center: nums(o.center) } : {}) });
      return { cov: r.cov.flat(), center: r.center, "n.obs": r.nObs, ...(r.wt === undefined ? {} : { wt: r.wt }), ...(r.cor === undefined ? {} : { cor: r.cor.flat() }) };
    },
    normTol: TOL,
  },
  cov2cor: { call: (i) => warned(() => ({ value: cov2cor(rows(i.V, 3)).flat() })), normTol: TOL },
  princomp: {
    call: (i, o) => {
      const cm = unwrap(o.covmat);
      return pcFields(princomp(matOf(i), { ...(o as Opts), ...(cm === undefined ? {} : { covmat: rowsOf(cm, 3) }) }));
    },
    normTol: TOL,
  },
  "predict.princomp": {
    call: (i) => {
      const fit = princomp(matOf(i));
      return { ...pcFields(fit), predicted: princompPredict(fit, matOf(i, "newdata", "newnrow")).flat() };
    },
    normTol: TOL,
  },
  "summary.princomp": {
    call: (i) => {
      const s = princompSummary(princomp(matOf(i)));
      return { sdev: squares(s.sdev), proportion: s.proportion };
    },
    normTol: TOL,
  },
  varimax: {
    call: (i, o) => {
      const r = varimax(matOf(i, "L"), o as Opts);
      return { loadings: r.loadings.flat(), rotmat: r.rotmat.flat() };
    },
    normTol: TOL,
  },
  promax: {
    call: (i, o) => {
      const r = promax(matOf(i, "L"), o as Opts);
      return { loadings: r.loadings.flat(), rotmat: r.rotmat.flat() };
    },
    normTol: TOL,
  },
  cancor: {
    call: (i, o) => {
      const n = nums(i.nrow)[0]!;
      const r = cancor(matOf(i), rows(i.y, n), { ...(o as Opts), ...(o.xNames === undefined ? {} : { xNames: ["a", "b"] }), ...(o.yNames === undefined ? {} : { yNames: ["c", "d"] }) });
      // the correlations (in [0, 1]) compared absolutely: a 1 appended on both sides sets the normwise scale
      return { cor: [...r.cor, 1], xcoef: r.xcoef.values.flat(), xrow: r.xcoef.values.length, ycoef: r.ycoef.values.flat(), yrow: r.ycoef.values.length, xcenter: r.xcenter, ycenter: r.ycenter };
    },
    normTol: TOL,
  },
};

// R's signs turned as rStats.js turns its own (FuzzCall.prepareR: a copy of R's record), sdev as variances, and
// cancor's record as compared: its correlations with a 1 appended, its coefficients cut to one column per canonical
// correlation (NEW-mv-4, design: rStats.js returns those columns only; R's further columns complete a basis of the
// column space of x or y and are not canonical variates)
function orientR(c: FuzzCase): FuzzCase["r"] {
  if (c.r.value === undefined) return c.r;
  const v = { ...(c.r.value as Record<string, unknown>) };
  for (const k of ["sdev"]) if (v[k] !== undefined && c.fn !== "cancor") v[k] = (squares(v[k]) as number[]).map(String);
  if (c.fn === "cancor" && v.cor !== undefined) {
    const ncan = nums(v.cor).length;
    for (const k of ["xcoef", "ycoef"]) {
      const m = rows(v[k], nums(v[k === "xcoef" ? "xrow" : "yrow"])[0]!);
      v[k] = m.map((r) => r.slice(0, ncan)).flat().map(String);
    }
    v.cor = [...nums(v.cor).map(String), "1"];
  }
  if (["princomp", "predict.princomp"].includes(c.fn) && v.loadings !== undefined) {
    const L = rows(v.loadings, 3);
    const s = L[0]!.map((_, j) => signMax(column(L, j)));
    v.loadings = flipCols(L, s).flat().map(String);
    if (v.scores !== undefined) v.scores = flipCols(rows(v.scores, nums(v.scores).length / 3), s).flat().map(String);
    if (v.predicted !== undefined) v.predicted = flipCols(rows(v.predicted, nums(v.predicted).length / 3), s).flat().map(String);
  }
  if (c.fn === "cancor" && v.xcoef !== undefined) {
    for (const k of ["xcoef", "ycoef"]) {
      const m = rows(v[k], nums(v[k === "xcoef" ? "xrow" : "yrow"])[0]!);
      const s = m[0]!.map((_, j) => signFirst(column(m, j)));
      v[k] = flipCols(m, s).flat().map(String);
    }
  }
  return { ...c.r, value: v };
}
function orientJs(call: FuzzCall, fn: string): FuzzCall {
  return {
    ...call,
    call: (i, o) => {
      const f = call.call(i, o) as Record<string, unknown>;
      if (fn === "cancor") {
        for (const [k, r] of [["xcoef", "xrow"], ["ycoef", "yrow"]] as const) {
          const m = rows(f[k], f[r] as number);
          const s = m[0]!.map((_, j) => signFirst(column(m, j)));
          f[k] = flipCols(m, s).flat();
        }
      }
      return f;
    },
  };
}
for (const fn of ["cancor"]) CALLS[fn] = orientJs(CALLS[fn]!, fn);
for (const fn of ["princomp", "predict.princomp", "summary.princomp", "cancor"]) CALLS[fn] = { ...CALLS[fn]!, prepareR: orientR };

type Fields = Record<string, unknown>;
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
/** rStats.js's fields of a case as compared (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields;
  } catch {
    return undefined;
  }
}
/** rStats.js agrees with R's record (as compared) on these fields within tol normwise */
function within(c: FuzzCase, fields: string[], tol: number): boolean {
  const j = js(c);
  const r = (CALLS[c.fn]!.prepareR?.(c) ?? c.r).value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  return fields.every((f) => {
    const a = nums(j[f]), b = nums(r[f]);
    const scale = Math.max(0, ...b.filter(Number.isFinite).map(Math.abs));
    return a.length === b.length && a.every((x, k) => Math.abs(x - b[k]!) <= tol * scale);
  });
}
function thrownBy(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/** Every row of a loadings matrix within `angle` radians of the first nonzero row's direction (or its opposite) */
function parallelRows(L: number[][], angle: number): boolean {
  const unit = L.filter((r) => r.some((v) => v !== 0)).map((r) => {
    const n = Math.hypot(...r);
    return r.map((v) => v / n);
  });
  return unit.every((u) => Math.acos(Math.min(1, Math.abs(u.reduce((s, v, k) => s + v * unit[0]![k]!, 0)))) <= angle);
}
const rDistInfOrZero = (c: FuzzCase): boolean => nums(rv(c).values).some((v) => v === 0 || !Number.isFinite(v));
const R_INF_IN_HCLUST = /^NA\/NaN\/Inf in foreign function call \(arg 10\)$/;

const KNOWN: KnownFuzz[] = [
  // dist, hclust, cutree: R's distances overflow to Inf at 1e300 (and its hclust then stops) or underflow to 0 at
  // 1e-300 (ties at 0, other merges and clusters); rStats.js's are the scale-equivariant finite ones
  {
    fn: "dist",
    when: (c) => scaled(c) && (rDistInfOrZero(c) || (c.opts.method === "canberra" && has(c, "scaleHuge"))),
    reason: "D0684 (design): dist at 1e300 or 1e-300: R's direct sums overflow to Inf or underflow to 0 (canberra's |x + y| overflows, giving 0); rStats.js keeps the finite distance",
  },
  ...(["hclust", "cutree"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleHuge") && R_INF_IN_HCLUST.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D0684 (design): at 1e300 R's dist overflows to Inf and its hclust stops (\"NA/NaN/Inf in foreign function call (arg 10)\"); rStats.js's finite distances are clustered",
  })),
  ...(["hclust", "cutree"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleTiny") && c.r.error === undefined && js(c) !== undefined && (fn === "cutree" || nums(rv(c).height).some((v) => v === 0)),
    reason: "D0684 (design): at 1e-300 R's dist underflows to 0, so its tree has heights 0 (merges among the ties in their order, other clusters for a cut); rStats.js clusters the finite distances",
  })),
  {
    fn: "cutree",
    when: (c) => Array.isArray(c.opts.k) && c.opts.k.length >= 2 && c.opts.h !== undefined && nums(c.opts.h).length !== c.opts.k.length &&
      /^length of 'dimnames' \[2\] not equal to array extent$/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D1198 (NEW-mv-1, r-bug): cutree with k of 2 or more values and h also given: ?cutree says k overrides h, but R names the columns by h and stops where their numbers differ (\"length of 'dimnames' [2] not equal to array extent\"; experiments/check1351-p2e-cutree1); rStats.js returns the clusters for k",
  },
  // princomp: the scores of columns far from 0 against their spread
  ...(["princomp", "predict.princomp"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const m = matOf(c.input), first = m[0]!.map((_, j) => farValue([column(m, j)]) ?? 0);
      const own = nums(js(c)?.scores);
      if (first.every((v) => v === 0) || own.length !== m.length * first.length || c.opts.newdata !== undefined) return false;
      const z = princomp(m.map((r) => r.map((v, j) => v - first[j]!)), { cor: c.opts.cor === true }).scores!.flat();
      const size = Math.max(...z.map(Math.abs));
      return z.every((v, i) => near(Math.abs(own[i]!) / size, Math.abs(v) / size, 1e-8));
    },
    reason: "D1710: columns far from 0 against their spread: R rounds their means before it subtracts them, and its scores are off by that rounding; rStats.js's are those of the columns less one of their values, an exact shift (check: that)",
  })),
  // varimax and promax
  ...(["varimax", "promax"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => scaled(c) && !has(c, "na") && js(c) !== undefined && (c.r.error !== undefined || nums(rv(c).loadings).some(Number.isNaN) || rv(c).rotmat?.toString() === "1,0,0,1"),
    reason: "D1203 (NEW-mv-2, r-fails): loadings of 1e-300 or 1e294: R's row lengths, cubes or powers underflow or overflow, and it stops (\"infinite or missing values in 'x'\", \"NA/NaN/Inf in 'x'\"), returns NaN loadings or leaves them unrotated; rStats.js rotates them as the same loadings scaled by a power of 2 (scale-equivariant)",
  })),
  {
    fn: "promax",
    when: (c) => Number(c.opts.m) <= 1 && nums(rv(c).loadings).every(Number.isNaN),
    reason: "D0401: promax with m <= 1 is an error; R returns NA loadings and rotation",
  },
  {
    fn: "varimax",
    when: (c) => has(c, "offset") && parallelRows(matOf(c.input, "L"), 1e-4) && js(c) !== undefined,
    reason: "D1204 (NEW-mv-3, ill-posed): loadings whose rows all point within 1e-4 radians of one direction (a common offset of 1e8, or 95.37 = 1e8 2^-20): the varimax criterion is flat to rounding (its terms cancel), so the rotation is not determined and R's and rStats.js's iterations end at different rotations",
  },
  // cancor
  {
    fn: "cancor",
    when: (c) => nums(c.input.nrow)[0] === 1 && /at least two rows and one column are required/.test(thrownBy(c)),
    reason: "D0401: canonical correlation of one row is an error; R returns correlations of 1 from the given centres",
  },
  {
    fn: "cancor",
    when: (c) => has(c, "scaleHuge") && /^NA\/NaN\/Inf in foreign function call/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D1206 (NEW-mv-5, r-fails): cancor of values near 1e308: R's cross-products overflow and its QR stops (\"NA/NaN/Inf in foreign function call (arg 1)\"); rStats.js scales each column by a power of 2 first",
  },
  {
    fn: "cancor",
    when: (c) => has(c, "offset") && within(c, ["cor", "xcoef", "ycoef"], 1e-6),
    reason: "D1207 (NEW-mv-6, ill-conditioned): columns on an offset of 1e8 times their spread: centring (or the nearly parallel uncentred columns) leaves about 1e-8 relative rounding in the data, and the coefficients agree with R's to that (4e-8 and 3e-11 here)",
  },
  {
    fn: "cancor",
    when: (c) => {
      const r = nums(rv(c).cor);
      return r.some((v) => v <= 1e-12) || r.some((v, k) => k > 0 && Math.abs(v - r[k - 1]!) <= 1e-12);
    },
    reason: "D1207 (NEW-mv-7, ill-posed): a canonical correlation of 0 to rounding (a matrix constant across the rows) or two equal ones (both 1 with two rows): its coefficients are not determined (any direction, or any rotation within the pair), and R's and rStats.js's differ",
  },
];

describe("the basic multivariate functions on covering arrays against R (fuzz1351-multivariate-basic)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
