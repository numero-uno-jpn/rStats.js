// meta's baujat and metareg on metagen fits and metaprop's GLMM (metapropGlmm) on covering arrays of their options and
// input axes (1.35.1 P3w, tests group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Cmeta.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Cmeta.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { baujat, metagen, metapropGlmm, metareg } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-Cmeta";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const MF = [
  "TE", "seTE", "k", "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common",
  "TE.random", "seTE.random", "lower.random", "upper.random", "statistic.random", "pval.random", "seTE.predict",
  "lower.predict", "upper.predict", "tau2", "tau", "H", "lower.H", "upper.H", "I2", "lower.I2", "upper.I2",
] as const;
const fit = (i: Opts, o: Opts) => metagen(nums(i.TE), nums(i.seTE), o.methodTau === undefined ? {} : { methodTau: o.methodTau });

const CALLS: Record<string, FuzzCall> = {
  baujat: { call: (i, o) => baujat(fit(i, o)) as unknown as Fields },
  metareg: {
    call: (i, o) => {
      const r = metareg(fit(i, o), (i.mods as unknown[]).map(nums));
      return {
        tau2: r.tau2, "se.tau2": r["se.tau2"], QE: r.QE, QEp: r.QEp, QM: r.QM, QMp: r.QMp, k: r.k, p: r.p, beta: r.beta.rows.map((x) => x[0]!),
        se: r.se, zval: r.zval, pval: r.pval, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"], warnings: r.warnings,
      };
    },
  },
  metapropGlmm: {
    call: (i, o) => {
      const m = metapropGlmm(nums(i.event), nums(i.n), o) as unknown as Record<string, unknown>;
      const out: Fields = { warnings: m.warnings };
      for (const f of [...MF, "Q", "df.Q", "pval.Q"]) out[f] = m[f];
      return out;
    },
  },
};

const ax = (c: FuzzCase, a: string): boolean => c.axes?.includes(a) === true;
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rWarns = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const throwsWith = (c: FuzzCase, re: RegExp): boolean => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
};
/** the case agrees with R to a relative 1e-4 (and in its warnings) */
const within = (c: FuzzCase, tol: number): boolean => compareCall(c.r, () => CALLS[c.fn]!.call(c.input, camelOptions(c.opts)), { tol }).length === 0;
/** as within, R's warnings of its optimizer (bobyqa's convergence code) left out */
const withinOptimizer = (c: FuzzCase, tol: number): boolean =>
  rWarns(c, /convergence code \d+ from bobyqa/) && compareCall({ ...c.r, warnings: (c.r.warnings ?? []).filter((w) => !/convergence code \d+ from bobyqa/.test(w)) }, () => CALLS[c.fn]!.call(c.input, camelOptions(c.opts)), { tol }).length === 0;
const constantTE = (c: FuzzCase): boolean => new Set(nums(c.input.TE).filter((v) => !Number.isNaN(v))).size === 1;
const extremeScale = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");

const KNOWN: KnownFuzz[] = [
  {
    fn: "baujat",
    when: (c) => nums(c.input.TE).length === 1 && rError(c, /'x' and 'y' lengths differ/),
    reason: "D1333 (NEW-Cmeta-1, r-fails): one study: meta's baujat stops (\"'x' and 'y' lengths differ\", after metagen's \"Nothing calculated\"); rStats.js gives the study's coordinates",
  },
  {
    fn: "baujat",
    when: (c) => (extremeScale(c) && rError(c, /non-positive sampling variances/)) || rError(c, /tau2.max' too low|Fisher scoring algorithm did not converge/),
    reason: "D1333 (NEW-Cmeta-2, r-fails): the fit under baujat fails in R: standard errors that underflow (scaleHuge with scaleTiny: \"non-positive sampling variances\"), the PM estimator's search (\"Value of 'tau2.max' too low\") or REML's Fisher scoring on effects near 1e8 with an outlier (\"did not converge\"); rStats.js gives the coordinates",
  },
  {
    fn: "baujat",
    when: (c) => constantTE(c) && nums((c.r.value as Opts)?.x).every((v) => v < 0.05),
    reason: "D1334 (NEW-Cmeta-3, rounding): equal effects (near 1e8 with standard errors near 1e-306): every contribution is 0, R's are rounding noise of the pooled estimate",
  },
  {
    fn: "baujat",
    when: (c) => {
      const te = nums(c.input.TE).filter((v) => !Number.isNaN(v));
      return ax(c, "offset") && (Math.max(...te) - Math.min(...te)) / Math.abs(te[0]!) < 1e-10;
    },
    reason: "D1334 (NEW-Cmeta-7, R's rounding): effects near 1e8 apart by 1e-4 or less with standard errors near 1e-7: R's contributions and influences lose up to 2% in TE - TE.common; rStats.js works on the effects' differences (from 1.35.1)",
  },
  {
    fn: "baujat",
    when: (c) => {
      // checked: rStats.js's coordinates are those of the fit without the missing studies
      if (!(nums(c.input.TE).some(Number.isNaN) && rError(c, /invalid 'pos' value|singular matrix/))) return false;
      const keep = nums(c.input.TE).map((v) => !Number.isNaN(v));
      const sub = { ...c.input, TE: (c.input.TE as unknown[]).filter((_, i) => keep[i]), seTE: (c.input.seTE as unknown[]).filter((_, i) => keep[i]) };
      return JSON.stringify(CALLS.baujat!.call(c.input, camelOptions(c.opts))) === JSON.stringify({ ...(CALLS.baujat!.call(sub, camelOptions(c.opts)) as object), studlab: (CALLS.baujat!.call(c.input, camelOptions(c.opts)) as unknown as Opts).studlab });
    },
    reason: "D1499 (r-fails): meta's baujat stops on a fit with a missing study (\"invalid 'pos' value\"; \"singular matrix 'a' in solve\" at extreme scales); rStats.js gives the coordinates of the studies used (R's baujat of the fit without the missing study)",
  },
  {
    fn: "metareg",
    when: (c) => {
      const te = nums(c.input.TE).filter((v) => !Number.isNaN(v));
      return ax(c, "offset") && !(constantTE(c) && nums((c.r.value as Opts)?.beta).slice(1).every((v) => Math.abs(v) < 1e-5)) && (Math.max(...te) - Math.min(...te)) <= 1e-13 * Math.abs(te[0]!);
    },
    // (cases compared from 1.47.0, when a missing estimate stopped being an error of metagen, D1425)
    reason: "D1334 (rounding): effects near 1e8 apart by about 1e-6 (offset) with standard errors near 1e-7: the moderators' coefficients are at the rounding level of the effects (1e-15 relative), so QM, QE, z and p are rounding noise in R and rStats.js alike",
  },
  {
    fn: "metareg",
    when: (c) => {
      // R's slopes are rounding noise of the common effect; rStats.js's (on the effects less that value) are 0
      if (!(constantTE(c) && ax(c, "scaleHuge"))) return false;
      const rb = nums((c.r.value as Opts)?.beta), jb = (CALLS.metareg!.call(c.input, camelOptions(c.opts)) as Opts).beta as number[];
      return rb.length > 1 && rb.slice(1).every((v) => Math.abs(v) < 1e-14 * Math.abs(rb[0]!)) && jb.slice(1).every((v) => v === 0) && Math.abs(jb[0]! - rb[0]!) <= 1e-15 * Math.abs(rb[0]!);
    },
    reason: "D1528 (r-inaccurate; UNRESOLVED-Cmeta-1 until 1.47.0): equal effects near 1e293 with standard errors near 1e-7 (case 95): R's slope 1.77e277 is rounding noise of the constant 3.09e293 (and so its z, p and QM Inf); rStats.js fits the effects less their common value (one scale for both made (seTE / c)^2 underflow before, and rma refused the fit) and gives the slope 0, QM 0, with R's intercept, standard errors and se(tau2)",
  },
  {
    fn: "metareg",
    when: (c) => ax(c, "scaleTiny") && rError(c, /non-positive sampling variances/),
    reason: "D1333 (NEW-Cmeta-2, r-fails): standard errors near 1e-300: their squares underflow to 0 in R (\"DL estimator cannot be used when there are non-positive sampling variances\"); rStats.js divides them by a power of two first",
  },
  {
    fn: "metareg",
    when: (c) => Number.isNaN(nums((c.r.value as Opts)?.["se.tau2"])[0]!) && rWarns(c, /Redundant predictors dropped/),
    reason: "D1336 (NEW-Cmeta-4): redundant moderators dropped (as many coefficients as studies left): metafor's standard error of tau2 is NA, rStats.js's the inverse of the information",
  },
  {
    fn: "metareg",
    when: (c) => constantTE(c) && nums((c.r.value as Opts)?.beta).slice(1).every((v) => Math.abs(v) < 1e-5),
    reason: "D1334 (NEW-Cmeta-3, rounding): equal effects: the slopes are 0, R's and rStats.js's are rounding noise of 1e-6 (and their z and p)",
  },
  {
    fn: "metapropGlmm",
    when: (c) => within(c, 1e-3) || withinOptimizer(c, 1e-3),
    reason: "D0874: metafor's rma.glmm (under meta's metaprop) stops short of the optimum and takes the standard errors from a finite-difference Hessian, also with bobyqa's rhoend 1e-12: the values differ by up to 1.1e-4 (two studies), and R may warn of bobyqa's convergence code 3",
  },
  {
    fn: "metapropGlmm",
    when: (c) => equalProportions(c) && rWarns(c, /Cannot fit ML model/),
    reason: "D1337 (NEW-Cmeta-5, r-fails): equal proportions in every study: metafor's ML fit fails (its error a warning of meta's) and meta reports the common-effect fit, with its normal interval also for the method HK; rStats.js gives the maximum of the likelihood, which is that fit with tau2 0 (1.49.2; an error before), with HK's t interval",
  },
  {
    fn: "metapropGlmm",
    when: (c) => nums(c.input.event).filter((v) => !Number.isNaN(v)).length < 2 && throwsWith(c, /at least two studies/),
    reason: "D1337 (NEW-Cmeta-5, design): one study left after a missing count: rStats.js needs two studies; metafor's fit fails (\"Number of parameters to be estimated is larger than the number of observations\", a warning of meta's) and meta reports the common-effect fit as the random one",
  },
  {
    fn: "metapropGlmm",
    when: (c) => rWarns(c, /glm.fit: algorithm did not converge/) && ax(c, "outlier"),
    reason: "D1338 (NEW-Cmeta-6, R's warning): a study of 5000 with 90% events beside small ones: R's glm warns \"algorithm did not converge\" where the values agree",
  },
];

/** Every study with both counts has the same proportion */
const equalProportions = (c: FuzzCase): boolean => {
  const x = nums(c.input.event), n = nums(c.input.n), p = x.map((v, i) => v / n[i]!).filter((v) => !Number.isNaN(v));
  return p.every((v) => v === p[0]);
};

describe("fuzz1351-tests-Cmeta: baujat, metareg and metaprop's GLMM on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
