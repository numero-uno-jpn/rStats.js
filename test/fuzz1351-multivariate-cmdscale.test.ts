// cmdscale on covering arrays of its options (k, add, xRet), each level alone, and outside the arrays largeN, one row
// and the scales, against R's stats::cmdscale (1.35.1, the small remnants of session 55; experiments/
// fuzz1351-multivariate-cmdscale.R, briefs/check-1.35.1/arrays/fuzz1351-multivariate-cmdscale.json). The distances are
// rStats.js's dist of the recorded data matrix, given as a dist object or (form "matrix") as the square matrix. The
// comparison is normwise (FuzzCall.normTol: each field within 1e-10 of its largest absolute value: eigenvectors).
import { describe, expect, it } from "vitest";
import { cmdscale, dist } from "../src/entries/multivariate.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-cmdscale";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-10;

function call(i: In, o: Opts): Fields {
  const d = dist(rows(i.x, nums(i.nrow)[0]!));
  const n = d.size;
  const arg = i.form === "matrix"
    ? Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
      if (r === c) return 0;
      const [a, b] = r < c ? [r, c] : [c, r];
      // the lower triangle by columns, as R's dist
      return d.values[n * a - (a * (a + 1)) / 2 + (b - a - 1)]!;
    }))
    : d;
  const f = cmdscale(arg, o);
  const out: Fields = {
    points: f.points.values.flat(), pcol: f.points.values[0]?.length ?? 0, eig: f.eig, GOF: f.GOF, ac: f.ac, warnings: f.warnings,
  };
  if (o.xRet === true) out.x = f.x!.values.flat();
  return out;
}

/**
 * R's record as compared: rStats.js orients each column of the points by its largest absolute element (D0690, design:
 * R's signs are LAPACK's), so R's columns are turned to agree with rStats.js's
 */
function prepare(c: FuzzCase): FuzzCase["r"] {
  if (c.r.value === undefined) return c.r;
  const v = { ...(c.r.value as Fields) };
  let j: Fields;
  try {
    j = call(c.input, camelOptions(c.opts));
  } catch {
    return c.r;
  }
  const k = nums(v.pcol)[0]!;
  const a = nums(j.points), b = nums(v.points);
  if (nums(j.pcol)[0] !== k || k === 0 || a.length !== b.length) return c.r;
  const s = Array.from({ length: k }, (_, q) => (b.reduce((t, x, i) => (i % k === q ? t + x * a[i]! : t), 0) < 0 ? -1 : 1));
  v.points = b.map((x, i) => String(x * s[i % k]!));
  return { ...c.r, value: v };
}

const CALLS: Record<string, FuzzCall> = {
  cmdscale: { call, normTol: TOL, prepareR: prepare },
};

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
function js(c: FuzzCase): Fields | undefined {
  try {
    return call(c.input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
/**
 * The columns past the eigenvalues that are a rounding of 0 differ (below 1e-12 of the largest in absolute value, of
 * either sign in R and in rStats.js, so R and rStats.js may keep a different number of columns): the eigenvalues, the
 * goodness of fit and the columns of the other eigenvalues (each turned to rStats.js's sign) agree to 1e-10
 */
function roundingColumns(c: FuzzCase): boolean {
  const j = js(c);
  const r = c.r.value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  const kr = nums(r.pcol)[0]!, kj = nums(j.pcol)[0]!;
  const er = nums(r.eig), ej = nums(j.eig);
  const top = Math.max(...er.map(Math.abs));
  const q = er.filter((x) => x > 1e-12 * top).length;
  if (er.length !== ej.length || !er.every((x, i) => Math.abs(x - ej[i]!) <= 1e-10 * top)) return false;
  if (!(q <= kr && q <= kj) || (kr === q && kj === q)) return false;
  if (![...er.slice(q, Math.max(kr, kj)), ...ej.slice(q, Math.max(kr, kj))].every((x) => Math.abs(x) <= 1e-12 * top)) return false;
  if (!nums(r.GOF).every((x, i) => Math.abs(x - nums(j.GOF)[i]!) <= 1e-10)) return false;
  const a = nums(j.points), b = nums(r.points), n = a.length / kj;
  const pa = Math.max(...a.map(Math.abs));
  for (let col = 0; col < q; col++) {
    const dot = Array.from({ length: n }, (_, i) => a[i * kj + col]! * b[i * kr + col]!).reduce((t, x) => t + x, 0);
    const sign = dot < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) if (Math.abs(a[i * kj + col]! - sign * b[i * kr + col]!) > 1e-10 * pa) return false;
  }
  return true;
}

/** Every number of rStats.js's fields within tol of R's (as compared, the columns turned) normwise, `skip` left out */
function within(c: FuzzCase, tol: number, skip: readonly string[]): boolean {
  const j = js(c);
  const r = prepare(c).value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  return Object.keys(r).filter((k) => !skip.includes(k)).every((k) => {
    const a = nums(j[k]), b = nums(r[k]);
    const scale = Math.max(0, ...b.filter(Number.isFinite).map(Math.abs));
    return a.length === b.length && a.every((x, i) => Math.abs(x - b[i]!) <= tol * scale);
  });
}
/** The Cailliez constant of both below 1e-6 of the largest distance: a rounding of its theoretical 0 (D0691) */
function cailliezRounding(c: FuzzCase): boolean {
  if (c.opts.add !== true) return false;
  const j = js(c);
  if (j === undefined || c.r.value === undefined) return false;
  const top = Math.max(...dist(rows(c.input.x, nums(c.input.nrow)[0]!)).values);
  return [nums(j.ac)[0]!, nums(rv(c).ac)[0]!].every((a) => Math.abs(a) <= 1e-6 * top) && within(c, 1e-6, ["ac"]);
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "cmdscale",
    when: cailliezRounding,
    reason: "D0691 (rounding): add with Euclidean distances (the theoretical Cailliez constant 0, a multiple eigenvalue of the 2n x 2n problem, so computed to about the square root of the rounding): R's constant and rStats.js's are roundings of 0 below 1e-6 of the largest distance (1e-15 against 2e-7, 3e-6 against 0) and the points, eigenvalues, goodness of fit and x agree to 1e-6 normwise",
  },
  {
    fn: "cmdscale",
    when: (c) => (has(c, "scaleHuge") || has(c, "scaleTiny")) && js(c) !== undefined &&
      (c.r.error === "infinite or missing values in 'x'" || (nums(rv(c).eig).every((x) => x === 0) && nums(rv(c).pcol)[0] === 0)),
    reason: "D1201's kind (NEW-mv-20) (r-fails, D0684's kind): data near 1e300 or 1e-300: R's squared distances overflow to Inf (\"infinite or missing values in 'x'\") or underflow to 0 (every eigenvalue 0, no column, \"only 0 of the first 2 eigenvalues are > 0\"); rStats.js's scaling keeps their scale (D0692)",
  },
  {
    fn: "cmdscale",
    when: roundingColumns,
    reason: "D1201's kind (NEW-mv-25) (rounding): a configuration of fewer dimensions than k (a constant column with 3 rows): the next eigenvalue is a rounding of 0 (1e-27 or 2e-23 beside 2e-11 or 4e-8), of either sign: R keeps one column where it is negative (\"only 1 of the first 2 eigenvalues are > 0\") and rStats.js a second one of about 1e-14 where it is positive, or both a second column of different roundings (4e-12 against 3e-12); the eigenvalues, the goodness of fit and the other columns agree",
  },
];

describe("cmdscale on covering arrays against R (fuzz1351-multivariate-cmdscale)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(counts.cmdscale ?? 0).toBeGreaterThan(0);
  });
});
