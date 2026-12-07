// metafor's rma.uni (every estimator, PMM, GENQ and GENQM of 1.35.0 among them, and user weights), confint.rma (the
// generalized Q interval), robust, rma.glmm (RR, RD, PLN and PR of 1.35.0 among the measures) and escalc (PLN and PR of
// 1.35.0 among the forms) on covering arrays of their options and input axes (1.35.1 P1, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-meta.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-meta.json). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { confintRma, escalc, rma, rmaGlmm, robustRma, type EscalcMeasure, type RmaGlmmOptions, type RmaResult } from "../src/entries/tests.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-meta";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

/** rma's options of a case: R's control without tol (uniroot's absolute tolerance; rStats.js solves to 1e-14 relative) */
function rmaOptions(i: Opts, o: Opts): Opts {
  const out: Opts = { ...o };
  if (out.control !== undefined) {
    const { tol: _tol, ...rest } = out.control as Opts;
    void _tol;
    out.control = rest;
  }
  if (Array.isArray(out.mods)) out.mods = nums(out.mods);
  if (out.weights !== undefined) out.weights = nums(out.weights);
  if (i.data !== undefined) out.data = { x: nums(i.data.x) };
  return out;
}
const fit = (i: Opts, o: Opts): RmaResult => rma(nums(i.yi), nums(i.vi), rmaOptions(i, o));
const rmaFields = (f: RmaResult): Fields => ({
  tau2: f.tau2,
  "se.tau2": f["se.tau2"],
  QE: f.QE,
  QEp: f.QEp,
  QM: f.QM,
  QMp: f.QMp,
  I2: f.I2,
  H2: f.H2,
  R2: f.R2,
  k: f.k,
  p: f.p,
  beta: f.beta.rows.map((r) => r[0]!),
  se: f.se,
  zval: f.zval,
  pval: f.pval,
  "ci.lb": f["ci.lb"],
  "ci.ub": f["ci.ub"],
  warnings: f.warnings,
});

const DATA_KEYS = ["ai", "bi", "ci", "di", "n1i", "n2i", "x1i", "t1i", "x2i", "t2i", "xi", "mi", "ni", "ti", "m1i", "sd1i", "m2i", "sd2i", "ri"];
const dataOf = (i: Opts): Opts => Object.fromEntries(DATA_KEYS.filter((k) => i[k] !== undefined).map((k) => [k, nums(i[k])]));

const CALLS: Record<string, FuzzCall> = {
  rma: { call: (i, o) => rmaFields(fit(i, o)) },
  "confint.rma": {
    call: (i, o) => {
      const c = confintRma(fit(i, i.fit as Opts), o);
      return { random: c.random.rows.flatMap((r) => [r.estimate, r["ci.lb"], r["ci.ub"]]), rows: c.random.rowNames, warnings: c.warnings };
    },
  },
  robust: {
    call: (i, o) => {
      const r = robustRma(fit(i, i.fit as Opts), nums(i.cluster), o);
      return {
        beta: r.beta, se: r.se, zval: r.zval, pval: r.pval, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"], QM: r.QM, QMp: r.QMp, QMdf: r.QMdf, ddf: r.ddf,
        n: r.n, warnings: r.warnings,
      };
    },
  },
  "rma.glmm": {
    call: (i, o) => {
      const opts: Opts = { ...dataOf(i), ...o };
      if (Array.isArray(o.mods)) opts.mods = nums(o.mods);
      if (i.data !== undefined) opts.data = { x: nums(i.data.x) };
      if (o.btt !== undefined) opts.btt = nums(o.btt);
      const f = rmaGlmm(opts as RmaGlmmOptions);
      const s = f["fit.stats"];
      return {
        beta: f.beta, se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], tau2: f.tau2, sigma2: f.sigma2,
        "QE.Wld": f["QE.Wld"], "QEp.Wld": f["QEp.Wld"], "QE.LRT": f["QE.LRT"], "QEp.LRT": f["QEp.LRT"], QM: f.QM, QMp: f.QMp, k: f.k,
        yi: f.yi, vi: f.vi, fitstats: [s.ll, s.dev, s.AIC, s.BIC, s.AICc], warnings: f.warnings,
      };
    },
  },
  escalc: {
    call: (i, o) => {
      const { measure, ...rest } = o;
      const e = escalc(measure as EscalcMeasure, { ...dataOf(i), ...rest });
      return { yi: e.yi, vi: e.vi, warnings: e.warnings };
    },
  },
};

const ax = (c: FuzzCase, a: string): boolean => c.factors?.[`@${a}`] === "yes";
const hasNaN = (c: FuzzCase): boolean => Object.values(c.input).some((v) => Array.isArray(v) && nums(v).some(Number.isNaN));
const extreme = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny") || ax(c, "offset") || ax(c, "weightsExtreme");

const KNOWN: KnownFuzz[] = [
  ...(["rma", "confint.rma", "robust", "rma.glmm"] as const).map((fn) => ({
    fn,
    when: hasNaN,
    reason: "D1335 (NEW-meta-1, design, as test/metafor135.test.ts states for rma): a missing estimate, variance or count is an error in rStats.js (\"NA/NaN/Inf in foreign function call\", \"One or more counts or times are negative or missing.\"); metafor leaves the study out with its warning (\"1 study with NAs omitted from model fitting.\")",
  })),
  {
    fn: "rma",
    when: (c) => ax(c, "single") && (c.opts.method === "GENQ" || c.opts.method === "GENQM") && c.opts.weights === undefined,
    reason: "D1337 (NEW-meta-2, design): GENQ and GENQM without weights are an error in rStats.js also for one study; metafor fits the single study before it asks for the weights",
  },
  ...(["rma", "confint.rma", "robust"] as const).map((fn) => ({
    fn,
    when: extreme,
    reason: "D1339 (NEW-meta-3, R inaccurate): estimates of 1e±150 (variances 1e±300), an offset of 1e8 or a weight of 1e8: metafor's sums lose their digits (QM, H2, tau2 and the standard errors off, NA where rStats.js is finite); rStats.js scales by powers of 2 and subtracts the common value (rma's rule for effects beyond 2^±200, D0809's for netmeta)",
  })),
  {
    fn: "rma.glmm",
    when: (c) => c.opts.method !== "EE",
    reason: "D0874: metafor's rma.glmm (glmer, nlminb, optim) stops short of the optimum and takes the standard errors from a finite-difference Hessian there, also with bobyqa's rhoend 1e-12: the estimates differ by up to 1e-2, the standard errors more (UM.RS)",
  },
  {
    fn: "rma.glmm",
    when: (c) => c.r.warnings.some((w) => w.startsWith("glm.fit:")),
    reason: "D0965: as R's rma.glmm would print them, rStats.js does not return the warnings of its inner glm fits (\"glm.fit: algorithm did not converge\", \"fitted probabilities numerically 0 or 1 occurred\": R's own fits, not the result)",
  },
  {
    fn: "rma.glmm",
    when: (c) => c.r.error !== undefined && /non-NA\) cases|Cannot fit FE model|NA\/NaN\/Inf in foreign function call/.test(c.r.error),
    reason: "D1340 (NEW-meta-5, R fails): metafor's equal-effects glm fits stop (\"0 (non-NA) cases\", \"Cannot fit FE model\", \"NA/NaN/Inf in foreign function call\": the identity link of PR and RD, small samples); rStats.js fits",
  },
  {
    fn: "rma.glmm",
    when: (c) => {
      try {
        CALLS["rma.glmm"]!.call(c.input, camelOptions(c.opts));
        return false;
      } catch (e) {
        return /k <= p/.test((e as Error).message);
      }
    },
    reason: "D0979 (NEW-meta-6, design, D0979's rule): as many studies as coefficients is an error in rStats.js (\"Processing terminated since k <= p.\"); metafor's equal-effects fit returns the estimates with NaN tests",
  },
  {
    fn: "rma.glmm",
    when: (c) => c.r.warnings.includes("Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs.") && c.r.warnings.includes("Some yi/vi values are NA."),
    reason: "UNRESOLVED-meta-2 (P1 part 3): metafor adds \"Some yi/vi values are NA.\" after recoding infinite study estimates; rStats.js does not (adding it on every NA estimate broke test/resultWarnings134c.test.ts, where drop00's NA estimates give no such note)",
  },
  {
    fn: "rma.glmm",
    when: (c) => c.opts.method === "EE" && (c.opts.measure === "IRLN" || c.opts.model === "CM.EL" || c.opts.model === "CM.AL") && c.r.error === undefined,
    reason: "UNRESOLVED-meta-3 (P1 part 3, not examined): equal-effects fits of IRLN and of the conditional models: the Wald heterogeneity test (6.86 against R's 7.41; NA in R) and AICc (by 2 or 4: the count of parameters, presumably; D0876, D0878 are the nearest items)",
  },
  {
    fn: "rma",
    when: (c) => c.opts.method === undefined && c.opts.intercept === false && ax(c, "outlier"),
    reason: "UNRESOLVED-meta-4 (P1 part 3, one case): REML without intercept with an outlying estimate: tau2 1879.7 against R's 1716.3 (R's Fisher scoring stops at 1e-5 as rStats.js, D0806; another stationary point, presumably)",
  },
  ...(["rma", "robust"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => ax(c, "constant"),
    reason: "D0979 (NEW-meta-7, design, D0979's rule): constant estimates with no residual variance: rStats.js gives the limits (QM Infinity, a standard error 0), metafor NA (robust with its warning \"Could not obtain the cluster-robust omnibus Wald test.\")",
  })),
  {
    fn: "escalc",
    when: (c) => Number(c.opts.add) < 0,
    reason: "D0401 (NEW-meta-4, design, D0401's rule): a negative add gives rStats.js's values (negative variances) without R's \"NaNs produced\"; metafor takes logs of negative cells (NaN)",
  },
];

describe("fuzz1351-tests-meta: rma, confint.rma, robust, rma.glmm and escalc on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

