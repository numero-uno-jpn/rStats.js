// omega on covering arrays of its options and the input axes (1.35.1 P3t, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-omega.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-omega.json): psych's omega
// on data of a general factor and three group factors, or on their correlation matrix (covmat). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { omega } from "../src/entries/tests.js";
import { cor, eigen } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-omega";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const matrix = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));

const CALLS: Record<string, FuzzCall> = {
  omega: {
    call: (i, o) => {
      const opts: Any = {};
      if (o.nfactors !== undefined) opts.nfactors = o.nfactors;
      if (o.covmat !== undefined) opts.covmat = matrix(o.covmat);
      const r = omega(i.x === null || i.x === undefined ? null : matrix(i.x), opts);
      return {
        omegaH: r.omegaH, omegaLim: r.omegaLim, alpha: r.alpha, omegaTot: r.omegaTot, G6: r.G6, ECV: r.ECV,
        sl: r.sl.flat(), gloading: r.gloading, key: r.key, omegaGroup: r.omegaGroup.flat(), messages: r.messages, warnings: r.warnings,
      };
    },
    keepStrings: true,
  },
};

/** The smallest eigenvalue of the case's correlation matrix (that of x, pairwise, or covmat), NaN when it has NA */
function minEigen(i: Any, o: Any): number {
  const R = o.covmat !== undefined ? matrix(o.covmat) : (cor(matrix(i.x), undefined, { use: "pairwise.complete.obs" }) as number[][]);
  if (R.flat().some((v) => !Number.isFinite(v))) return NaN;
  return Math.min(...eigen(R, { symmetric: true }).values);
}
const SMOOTHED = "Matrix was not positive definite, smoothing was done";

/** The smallest uniqueness (u2) of rStats.js's first-order fit: near the lower bound 0.005 of the minres fit */
function minU2(i: Any, o: Any): number {
  const r = omega(i.x === null || i.x === undefined ? null : matrix(i.x), { ...(o.nfactors === undefined ? {} : { nfactors: o.nfactors }), ...(o.covmat === undefined ? {} : { covmat: matrix(o.covmat) }) });
  const k = r.slNames.indexOf("u2");
  return Math.min(...r.sl.map((row) => row[k]!));
}

/** The residual sum of squares off the diagonal of a Schmid-Leiman table (general and group loadings; rows as the items, or reversed ones) */
function residual(i: Any, o: Any, sl: number[][]): number {
  const R = o.covmat !== undefined ? matrix(o.covmat) : (cor(matrix(i.x), undefined, { use: "pairwise.complete.obs" }) as number[][]);
  const loadings = sl.map((row) => row.slice(0, 1 + (o.nfactors ?? 3)));
  let sum = 0;
  // (a reversed item changes the signs of its row and of its correlations alike, so the smaller difference is meant)
  loadings.forEach((a, p) => loadings.slice(0, p).forEach((b, q) => {
    const m = a.reduce((t, v, k) => t + v * b[k]!, 0), r = R[p]![q]! / Math.sqrt(R[p]![p]! * R[q]![q]!);
    sum += Math.min((r - m) ** 2, (r + m) ** 2);
  }));
  return sum;
}
const tableOf = (flat: number[], items: number): number[][] => Array.from({ length: items }, (_, i) => flat.slice(i * (flat.length / items), (i + 1) * (flat.length / items)));

const KNOWN: KnownFuzz[] = [
  {
    fn: "omega",
    when: (c) => {
      if (c.r.error !== undefined || c.r.warnings.length > 0) return false;
      const o = c.opts as Any, f = omega(c.input.x === null || c.input.x === undefined ? null : matrix(c.input.x), { ...(o.nfactors === undefined ? {} : { nfactors: o.nfactors }), ...(o.covmat === undefined ? {} : { covmat: matrix(o.covmat) }) });
      const theirs = tableOf(nums((c.r.value as Any).sl.flat()), f.sl.length);
      return residual(c.input, o, f.sl) < 0.999 * residual(c.input, o, theirs);
    },
    reason: "D1719: several minima of the residual sum of squares: psych's search from one start stops at a higher one (check: the off-diagonal residual sum of squares of rStats.js's table is smaller than that of R's)",
  },
  {
    fn: "omega",
    when: (c) => c.r.error === undefined && c.r.warnings.length === 0 && minU2(c.input, c.opts) < 0.006,
    reason: "D0135: a uniqueness at the minres fit's lower bound 0.005 (a Heywood case; check: rStats.js's smallest u2 is below 0.006): psych's L-BFGS-B uses a gradient that is not its objective's and stops above the minimum there; rStats.js goes on to the minimum",
  },
  // fewer observations than items: a correlation matrix of rank below p, where psych smooths it (cor.smooth: eigenvalues
  // below 1e-12 raised to 1e-10) and the minres fit is ill-determined; R's omega of the matrix agrees neither with its
  // omega of the smoothed matrix nor with rStats.js's of either (1e-5 relative in experiments/check1351-p3t-omegasmooth1.txt)
  {
    fn: "omega",
    when: (c) => c.r.error === undefined && c.r.warnings.includes(SMOOTHED) && minEigen(c.input, c.opts) < 1e-10,
    reason: "D1331 (NEW-omega-1): a correlation matrix that is not positive definite (fewer observations than items; check: its smallest eigenvalue is below 1e-10 and R warns that it smoothed it): psych smooths it and its minres fit is ill-determined there; R's values differ from rStats.js's by 1e-5 to 1e-2, with R's notes (\"In factor.scores, the correlation matrix is singular ...\") and warnings of its own",
  },
];

describe("fuzz1351-tests-omega: omega on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts)).toEqual(["omega"]);
  });
});
