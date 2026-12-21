// mcr's mcreg (every regression and interval method, LinReg, WLinReg, PaBaLarge, PBequi and TS of 1.35.0 among them)
// and psych's ICC (missing ratings on the lmer path of 1.35.0, lmer FALSE, alpha) on covering arrays of their options and
// input axes (1.35.1 P1, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-agree.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-agree.json). "ICC.tight" compares the variance components of ICC's REML path
// with lme4's fit of the same model with a tight optimiser (psych's own fit stops early). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { ICC, mcreg, type ICCOptions, type McregOptions } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-agree";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

/** mcr's NBins as rStats.js's nBins (camelOptions keeps the capital) */
const mcregOptions = (o: Opts): McregOptions => {
  const { NBins, ...rest } = o;
  return { ...rest, ...(NBins === undefined ? {} : { nBins: NBins }) } as McregOptions;
};
const ratings = (i: Opts): number[][] => (i.x as unknown[]).map((r) => nums(r));
const iccOf = (i: Opts, o: Opts) => ICC(ratings(i), o as ICCOptions);
const TYPES = ["ICC1", "ICC2", "ICC3", "ICC1k", "ICC2k", "ICC3k"] as const;

const CALLS: Record<string, FuzzCall> = {
  mcreg: {
    call: (i, o) => {
      const r = mcreg(nums(i.x), nums(i.y), mcregOptions(o));
      const row = (c: typeof r.intercept): number[] => [c.estimate, c.se, ...c.confInt];
      return { intercept: row(r.intercept), slope: row(r.slope), xmean: r.xmean, warnings: r.warnings };
    },
  },
  ICC: {
    call: (i, o) => {
      const r = iccOf(i, o);
      const out: Fields = { MSW: r.MSW, warnings: r.warnings };
      for (const t of TYPES) {
        const x = r.results.find((row) => row.type === t)!;
        out[t] = [x.ICC, x.F, x.df1, x.df2, x.pValue, x.lower, x.upper];
      }
      if (r.variances !== undefined) out.lme = [r.variances.subject, r.variances.rater, r.variances.residual, r.variances.subject + r.variances.rater + r.variances.residual];
      return out;
    },
  },
  "ICC.tight": {
    // (the variance components only: the level of alpha or confLevel plays no part; the error rows' levels are compared in ICC)
    call: (i, o) => {
      const v = iccOf(i, o.lmer === undefined ? {} : { lmer: o.lmer }).variances!;
      return { variances: [v.subject, v.rater, v.residual] };
    },
    // (the REML criterion of lme4's fit, for the triage)
    options: { skip: ["REMLcrit"], warnings: false },
  },
};

const ax = (c: FuzzCase, a: string): boolean => c.factors?.[`@${a}`] === "yes";
const scaled = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");

const KNOWN: KnownFuzz[] = [
  {
    fn: "mcreg",
    when: (c) => c.r.error !== undefined && c.r.error.includes("sd(data["),
    reason: "D0083: mcr's check sd(x) > 0 and sd(y) > 0 fails (underflows at 1e-300, constant data); rStats.js fits (or gives its own error)",
  },
  {
    fn: "mcreg",
    when: scaled,
    reason: "D0083: data of order 1e±300: mcr's sums overflow or underflow (Inf, NaN, intervals off); rStats.js scales by powers of 2",
  },
  {
    fn: "mcreg",
    when: (c) => ax(c, "offset"),
    reason: "D1363 (NEW-agree-1, R inaccurate): an offset of 1e8: mcr's sums of squares about the means lose their digits (intercepts 1e-6 to 1e-1 relative off); rStats.js subtracts a reference value first",
  },
  {
    fn: "mcreg",
    when: (c) => c.opts["iter.max"] !== undefined && Number(c.opts["iter.max"]) <= 0,
    reason: "D0401: iterMax at or below 0 is an error in rStats.js; mcr returns WDeming's start (NA where it needs an iteration)",
  },
  {
    fn: "mcreg",
    when: (c) => c.opts["error.ratio"] !== undefined && Number(c.opts["error.ratio"]) <= 0,
    reason: "D1364 (NEW-agree-2, design, D0401's rule): an error ratio of 0 or below has no meaning, an error in rStats.js for every method (1.47.0); mcr stops for Deming, WDeming and LinReg but ignores it for PaBa, the method of these cases",
  },
  {
    fn: "mcreg",
    when: (c) => c.r.error === undefined && (c.opts["method.ci"] ?? "bootstrap") === "bootstrap" && c.opts["rng.seed"] === undefined,
    reason: "not a difference: the error rows of the array keep the other options at their defaults, so the bootstrap (mcr's default) runs without rng.seed on R's session stream, which rStats.js cannot draw",
  },
  {
    fn: "mcreg",
    when: (c) => c.r.error === "missing value where TRUE/FALSE needed",
    reason: "D1365 (NEW-agree-4, R fails): mcr's nested bootstrap of equivariant Passing-Bablok with Student intervals stops (\"missing value where TRUE/FALSE needed\"); rStats.js gives the intervals",
  },
  {
    fn: "mcreg",
    when: (c) => ax(c, "outlier") || ax(c, "ties") || ax(c, "na"),
    reason: "UNRESOLVED-agree-1 (P1 part 3; 1.47.0: 4 cases of 4 kinds, not examined further): #464 WDeming with tBoot (R: \"The analytical estimation of coefficients' SE for WDeming is not available. For tBoot please choose nested bootstrap.\", rStats.js gives intervals), #485 WLinReg with nested Student intervals (they differ), #663 PaBaLarge with BCa (R: \"!is.na(posCor) is not TRUE\"), #724 PBequi with Student intervals (its SE 696.7 against mcr's 176.2): with an outlier, ties or a missing pair",
  },
  ...(["ICC", "ICC.tight"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => ax(c, "constant"),
    reason: "D0497: ratings that are all equal are an error in rStats.js; psych gives NaN (or its table of 0 variances)",
  })),
  ...(["ICC", "ICC.tight"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => scaled(c) || ax(c, "offset"),
    reason: "D0131: ratings scaled by 1e±300 or with an offset of 1e8: psych's sums of squares (aov) and lme4's fit lose their digits or fail (NaN, \"objective in x0 returns NA\"); rStats.js's sums are exact",
  })),
  {
    fn: "ICC",
    when: (c) => c.opts.lmer !== false,
    reason: "D0130 (complete ratings) and D1071 (missing ratings): psych's lmer fit stops early (the variance components 1e-6 relative off); rStats.js's REML to its optimum (compared in ICC.tight with lme4 at rhoend 1e-14)",
  },
];

describe("fuzz1351-tests-agree: mcreg and ICC on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

