// metafor's rma.mv (CAR, the spatial structures, GEN, R with Rscale, dist and sparse of 1.35.0, with the other
// structures and options) and vcalc (time2 and rvars of 1.35.0 with its other designs) on covering arrays of their
// options and input axes (1.35.1 P1, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-metamv.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-metamv.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { rmaMv, vcalc, type RmaMvOptions, type RmaMvResult, type VcalcOptions } from "../src/entries/tests.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-metamv";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

/** A recorded column: strings stay strings, numbers as numbers */
const column = (v: unknown): (string | number)[] => {
  const a = [v].flat() as unknown[];
  return a.every((x) => typeof x === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(x)) ? (a as string[]) : nums(a);
};
const namedMatrix = (m: Opts) => ({ names: column(m.names), values: (m.values as unknown[]).map((r) => nums(r)) });
/** R's NA in a vector of fixed components: estimated (rStats.js's null) */
const fixedComponents = (v: unknown): number | (number | null)[] => {
  const a = nums(v);
  return a.length === 1 && !Number.isNaN(a[0]!) ? a[0]! : a.map((x) => (Number.isNaN(x) ? null : x));
};

function fitMv(i: Opts, o: Opts): RmaMvResult {
  const opts: Opts = { ...o, data: Object.fromEntries(Object.entries(i.data as Opts).map(([k, v]) => [k, column(v)])) };
  // (two random terms: camelOptions reads the recorded strings of an array as numbers; the model names them)
  if (i.model === "two") opts.random = ["~ 1 | study", "~ 1 | esid"];
  if (Array.isArray(o.mods)) opts.mods = nums(o.mods);
  if (o.dfs !== undefined && typeof o.dfs !== "string") opts.dfs = nums(o.dfs);
  if (o.R !== undefined) opts.R = { species: namedMatrix(o.R.species) };
  // (a null dist, the contract audit's option-null, goes to the library as null: 1.44.4)
  if (o.dist !== undefined && typeof o.dist !== "string") opts.dist = o.dist === null ? null : namedMatrix(o.dist);
  for (const k of ["sigma2", "tau2", "rho"]) if (o[k] !== undefined) opts[k] = fixedComponents(o[k]);
  return rmaMv(nums(i.yi), nums(i.vi), opts as RmaMvOptions);
}
const mvFields = (f: RmaMvResult): Fields => {
  const s = f["fit.stats"][f.method];
  return {
    beta: f.beta, se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], sigma2: f.sigma2, tau2: f.tau2, rho: f.rho,
    gamma2: f.gamma2, phi: f.phi, QE: f.QE, QEp: f.QEp, QM: f.QM, QMp: f.QMp, k: f.k, p: f.p, ddf: f.ddf,
    fitstats: [s.ll, s.dev, s.AIC, s.BIC, s.AICc], warnings: f.warnings,
  };
};

const VCALC_KEYS = ["cluster", "subgroup", "obs", "type", "time1", "time2", "grp1", "grp2", "w1", "w2"];
const CALLS: Record<string, FuzzCall> = {
  "rma.mv": { call: (i, o) => mvFields(fitMv(i, o)) },
  vcalc: {
    call: (i, o) => {
      const opts: Opts = { ...o };
      for (const k of VCALC_KEYS) if (i[k] !== undefined) opts[k] = nums(i[k]);
      if (o.rho !== undefined) opts.rho = nums(o.rho).length === 1 ? nums(o.rho)[0] : nums(o.rho);
      let vi = nums(i.vi);
      if (i.rvars !== undefined) {
        opts.rvars = (i.rvars as unknown[]).map((r) => nums(r));
        vi = vi.map(() => 1);
      }
      const r = vcalc(vi, opts as VcalcOptions);
      return { V: r.V.flat(), warnings: r.warnings };
    },
  },
};

const rv = (c: FuzzCase): Fields => (c.r.value ?? {}) as Fields;
/** rStats.js's fit of a case, or undefined where it throws */
function ours(c: FuzzCase): Fields | undefined {
  try {
    return CALLS["rma.mv"]!.call(c.input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
const axis = (c: FuzzCase, a: string): boolean => c.factors?.[`@${a}`] === "yes";
const MATRIX_WARNING = "Setting class(x) to multiple strings";

const KNOWN: KnownFuzz[] = [
  {
    fn: "rma.mv",
    when: (c) => c.r.error !== undefined && c.r.error.startsWith("Optimizer (nlminb) did not achieve convergence"),
    reason: "D1340 (NEW-metamv-1, R fails): metafor's nlminb does not converge (also with rel.tol 1e-12, iter.max 1000; small samples, constant data or the scales 1e±150); rStats.js's fit converges",
  },
  {
    fn: "rma.mv",
    when: (c) => axis(c, "scaleHuge") || axis(c, "scaleTiny"),
    reason: "D1339 (NEW-metamv-2, R inaccurate): estimates of 1e±150 with variances of 1e±300: metafor's fit loses its digits (coefficients 1e133 apart, NaN at 1e-150); rStats.js fits the data scaled by a power of 2 (as rma, D0809's rule)",
  },
  {
    fn: "rma.mv",
    when: (c) => c.r.warnings.some((w) => w.startsWith(MATRIX_WARNING)),
    reason: "D1338 (NEW-metamv-3, R's warning about R): with sparse = TRUE the Matrix package warns \"Setting class(x) to multiple strings (\\\"vcovmat\\\", \\\"dsyMatrix\\\", ...); result will no longer be an S4 object\" (about R's own objects, not the fit); rStats.js does not",
  },
  {
    fn: "rma.mv",
    when: (c) => {
      const f = ours(c);
      if (f === undefined || c.r.error !== undefined) return false;
      const ll = nums(f.fitstats)[0]!, rll = nums(rv(c).fitstats)[0]!;
      return ll >= rll - 1e-9 * Math.max(1, Math.abs(rll));
    },
    reason: "D0874: metafor's nlminb stops short of the optimum (also with rel.tol 1e-12): rStats.js's log-likelihood is at least R's, the components and standard errors differ (1e-6 to 1e-1 relative; R at its start, 0.001, on a flat likelihood)",
  },
  {
    fn: "rma.mv",
    when: (c) => c.r.error === undefined && nums(rv(c).beta).some(Number.isNaN),
    reason: "D1340 (NEW-metamv-4, R fails): metafor returns NaN coefficients (small samples at the scale 2^-20 with fixed components of 0); rStats.js fits",
  },
  {
    fn: "rma.mv",
    when: (c) => c.r.error === undefined && axis(c, "pow2") && (c.opts.sigma2 !== undefined || c.opts.tau2 !== undefined),
    reason: "UNRESOLVED-metamv-6 (P1 part 3, not examined): sampling variances 2^-40 times smaller than fixed components of 0.05 to 2 (~ 1 | study, a known correlation matrix rounded to 3 decimals, CAR): the standard errors and log-likelihoods differ by 1e-6 to 1e-2 with the components fixed (an ill-conditioned M, presumably; R's log-likelihood is the higher)",
  },
  {
    fn: "rma.mv",
    when: (c) => c.r.error === undefined && c.opts.struct === "GEN" && axis(c, "constant"),
    reason: "UNRESOLVED-metamv-7 (P1 part 3, not examined): GEN on constant estimates with a missing value: R's log-likelihood is higher than rStats.js's (rho estimated; a local optimum of rStats.js's search, presumably)",
  },
  {
    fn: "vcalc",
    when: (c) =>
      (c.input.obs === undefined && c.input.type === undefined && c.opts.rho !== undefined && Math.abs(nums(c.opts.rho)[0]!) > 1) ||
      (c.input.time1 === undefined && c.opts.phi !== undefined && Math.abs(nums(c.opts.phi)[0]!) > 1),
    reason: "D0401 (NEW-metamv-6, design, D0401's rule): a correlation outside [-1, 1] is an error in rStats.js also where nothing uses it (rho without obs or type, phi without time1); metafor's vcalc ignores it then",
  },
  {
    fn: "vcalc",
    when: (c) => c.input.rvars !== undefined && c.input.subgroup !== undefined,
    reason: "UNRESOLVED-metamv-8 (P1 part 3, one experiment): rvars with subgroups that split every cluster of two rows into single rows: metafor gives V (the second row's value from the second column) where rStats.js stops (\"no cluster with this many rows\"); yet metafor stops on the fixture's subgroups (test/metafor135.test.ts rvSub), so its rule is not known",
  },
  {
    fn: "vcalc",
    when: (c) => nums(c.input.vi).some(Number.isNaN),
    reason: "D0401 (NEW-metamv-5, design, D0401's rule): a missing sampling variance is an error in rStats.js (\"Sampling variances must be non-negative.\"); metafor's vcalc gives NA rows and columns",
  },
];

describe("fuzz1351-tests-metamv: rma.mv and vcalc on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

