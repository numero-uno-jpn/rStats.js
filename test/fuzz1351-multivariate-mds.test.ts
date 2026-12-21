// sammon and isoMDS of /multivariate (MASS) on covering arrays of their options and the input axes (1.35.1 P2g,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-multivariate-mds.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-mds.json). Both start from cmdscale's configuration (or the y
// given) on the Euclidean distances of a data matrix. The comparison is normwise (FuzzCall.normTol: each field within
// 1e-8 of its largest absolute value: iterative fits that stop by a relative tolerance on the stress).
import { describe, expect, it } from "vitest";
import { cmdscale, dist, isoMDS, sammon } from "../src/entries/multivariate.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-mds";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-8;

const matOf = (i: In): number[][] => rows(i.x, nums(i.nrow)[0]!);
/** The options as rStats.js's: y from its record { values, nrow } */
function optionsOf(o: Record<string, unknown>): Opts {
  const out: Opts = { ...o };
  const y = o.y as { values: unknown; nrow: unknown } | undefined;
  if (y !== undefined) out.y = rows(y.values, nums(y.nrow)[0]!);
  return out;
}
const fields = (f: { points: { values: number[][] }; stress: number; warnings: string[] }): Fields => ({
  points: f.points.values.flat(), pcol: f.points.values[0]?.length ?? 0, stress: f.stress, warnings: f.warnings,
});

const CALLS: Record<string, FuzzCall> = {
  sammon: { call: (i, o) => fields(sammon(dist(matOf(i)), optionsOf(o))), normTol: TOL, prepareR: (c) => prepare(c) },
  isoMDS: { call: (i, o) => fields(isoMDS(dist(matOf(i)), optionsOf(o))), normTol: TOL, prepareR: (c) => prepare(c) },
};
/**
 * R's record as compared: without y, the start is cmdscale's, whose columns rStats.js orients by its largest absolute
 * element (D0690, design: R's signs are LAPACK's), so R's configuration columns are turned to agree with rStats.js's
 */
function prepare(c: FuzzCase): FuzzCase["r"] {
  if (c.r.value === undefined || c.opts.y !== undefined) return c.r;
  const v = { ...(c.r.value as Fields) };
  const j = js(c);
  const k = nums(v.pcol)[0]!;
  if (j === undefined || nums(j.pcol)[0] !== k || k === 0) return c.r;
  const a = nums(j.points), b = nums(v.points);
  if (a.length !== b.length) return c.r;
  const s = Array.from({ length: k }, (_, q) => (b.reduce((t, x, i) => (i % k === q ? t + x * a[i]! : t), 0) < 0 ? -1 : 1));
  v.points = b.map((x, i) => String(x * s[i % k]!));
  return { ...c.r, value: v };
}

/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields;
  } catch {
    return undefined;
  }
}
function thrownBy(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const stresses = (c: FuzzCase): [number, number] => [nums(rv(c).stress)[0] ?? NaN, nums(js(c)?.stress)[0] ?? NaN];
/** rStats.js's points within tol of R's (as compared, the columns turned) normwise */
function pointsWithin(c: FuzzCase, tol: number): boolean {
  const j = js(c);
  const r = prepare(c).value as Fields | undefined;
  if (j === undefined || r === undefined) return false;
  const a = nums(j.points), b = nums(r.points);
  const scale = Math.max(0, ...b.filter(Number.isFinite).map(Math.abs));
  return a.length === b.length && a.every((x, i) => Math.abs(x - b[i]!) <= tol * scale);
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "sammon",
    when: (c) => (Number(c.opts.niter) < 0 || !Number.isInteger(Number(c.opts.niter ?? 0)) || Number(c.opts.magic) <= 0 || Number(c.opts.magic) > 0.5) &&
      /'niter' must be a non-negative integer|'magic' must be in \(0, 0\.5\]/.test(thrownBy(c)),
    reason: "D0401 (NEW-mv-19, D0401): sammon's niter below 0 or fractional and magic outside (0, 0.5] are errors; R runs with them (a negative or fractional niter as no iteration, magic as given)",
  },
  {
    fn: "isoMDS",
    when: (c) => (Number(c.opts.maxit) < 0 || !Number.isInteger(Number(c.opts.maxit ?? 0)) || Number(c.opts.p) < 0) &&
      /'maxit' must be non-negative|'p' must be positive/.test(thrownBy(c)),
    reason: "D0401 (NEW-mv-19, D0401): isoMDS's maxit below 0 or fractional and p below 0 are errors; R runs with them (p = 0, also an error here, does not return in R: experiments/check1351-p2g-probe1)",
  },
  ...(["sammon", "isoMDS"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "scaleHuge") || has(c, "scaleTiny")) && /^(Infs not allowed in 'd'|zero or negative distance between objects \d+ and \d+|infinite or missing values in 'x'|an initial configuration must be supplied with NA\/Infs in 'd')$/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D1201 (NEW-mv-20, r-fails, D0684's kind): data near 1e300 or 1e-300: R's distances overflow to Inf or their squares underflow to 0 (\"Infs not allowed in 'd'\", \"zero or negative distance between objects 1 and 2\"); rStats.js's distances and its scaling keep their scale (D0692)",
  })),
  ...(["sammon", "isoMDS"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const [r, j] = stresses(c);
      return r < (fn === "sammon" ? 1e-9 : 1e-11) && j < (fn === "sammon" ? 1e-9 : 1e-11) && pointsWithin(c, 1e-6);
    },
    reason: "D1202 (NEW-mv-21, rounding): a perfect fit (R's stress below 1e-9, or 1e-11 per cent for isoMDS): R's stress is its rounding (1e-14 where rStats.js has 0, or 1e-31 against 1e-32) and the configurations agree to 1e-6",
  })),
  {
    fn: "isoMDS",
    // checked: the start perturbed at the rounding level (cmdscale's times 1 + 2^-50) moves rStats.js's stress by at
    // least a third of its difference from R's
    when: (c) => {
      const [r, j] = stresses(c);
      if (!(Math.abs(j - r) > 1e-9 * r)) return false;
      const d = dist(matOf(c.input)), o = optionsOf(c.opts), y0 = cmdscale(d, { k: o.k ?? 2 }).points.values;
      const moved = isoMDS(d, { ...o, y: y0.map((row) => row.map((v) => v * (1 + 2 ** -50))) }).stress;
      return Math.abs(moved - j) >= Math.abs(j - r) / 3;
    },
    reason: "D1535 (note; UNRESOLVED-mv-1 until 1.47.0): isoMDS is R's optimizer now (optim's BFGS with reltol = tol and abstol 0.01, D0709), but on these data its path depends on the last bits of the stress's arithmetic: R's isoMDS and R's optim(method = \"BFGS\") on the same stress written in R part after 15 to 25 iterations (0.4095 and 0.5784 for case 176; 0.00578 and 0.00687 for 129; experiments/w147/w3/34b-isomds-p.R, 34c, 34d), and rStats.js's result moves as much with its start perturbed by 2^-50",
  },
  {
    fn: "isoMDS",
    when: (c) => c.r.error === "invalid initial configuration" && (c.r.warnings ?? []).some((w) => /^only 1 of the first 2 eigenvalues are > 0$/.test(w)) && js(c) !== undefined,
    reason: "D1201 (NEW-mv-25, rounding): a nearly one-dimensional configuration (a constant column on an offset): R's cmdscale finds one positive eigenvalue of the two and isoMDS stops (\"invalid initial configuration\"); rStats.js's second eigenvalue is a positive rounding (D0692's scaling) and it fits",
  },
];

describe("sammon and isoMDS on covering arrays against R (fuzz1351-multivariate-mds)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
