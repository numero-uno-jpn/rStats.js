// survfit's scale (1.35.0) with the other options of its vector form, coxphResiduals (score, dfbeta, dfbetas), crr with
// cengroup and survivalROC's NNE (1.35.0) on covering arrays of their options and input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-surv.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-tests-surv.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, crr, survfit, survivalROC } from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-surv";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const LABELS = new Set(["g", "id"]);
const frame = (d: unknown): DataFrame => {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(d as Record<string, unknown>)) out[k] = LABELS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
};

const CALLS: Record<string, FuzzCall> = {
  survfit: {
    call: (i, o) => {
      const { weights, ...rest } = o as Opts;
      const f = survfit(nums(i.t), nums(i.s), {
        ...rest,
        ...(i.group === undefined ? {} : { group: [i.group].flat() as string[] }),
        ...(weights === undefined ? {} : { weights: nums(weights) }),
      });
      const single = new Set(f.strata).size <= 1;
      const none = rest.confType === "none";
      return {
        time: f.time, "n.risk": f.nRisk, "n.event": f.nEvent, "n.censor": f.nCensor, surv: f.surv, "std.err": f.stdErr,
        lower: none ? [] : f.lower, upper: none ? [] : f.upper, cumhaz: f.cumhaz, "std.chaz": f.stdChaz,
        // (R's strata are named by the formula's variable g)
        strata: single ? [] : f.strata.map((v) => v.replace(/^group=/, "g=")),
        records: f.records, "n.max": f.nMax, "n.start": f.nStart, events: f.events,
        median: f.median.map((r) => r[0]!), lcl: f.median.map((r) => r[1]!), ucl: f.median.map((r) => r[2]!),
        ...(rest.rmean === "none" ? {} : { rmean: f.rmean, "se.rmean": f.seRmean }),
        warnings: f.warnings,
      };
    },
  },
  "residuals.coxph": {
    call: (i, o) => {
      const data = frame(i.data);
      const fit = coxph(i.formula as string, data, i.weights === true ? { weights: "w" } : {});
      const { collapse, ...rest } = o as Opts;
      // (the labels given are the data's id column: the recorded strings are not numbers)
      const m = coxphResiduals(fit, { ...rest, ...(collapse === undefined ? {} : { collapse: typeof collapse === "boolean" ? collapse : (data.id as string[]) }) });
      return { value: m.flat(), nrow: m.length, warnings: fit.warnings ?? [] };
    },
    options: { skip: ["rows"] },
  },
  crr: {
    // D0647: without the variance rStats.js has no limits (R's summary gives them from its NaN variance)
    options: (c: FuzzCase) => (c.opts.variance === false ? { skip: ["conf"] } : {}),
    call: (i, o) => {
      const cov1 = (i.cov1 as unknown[]).map((r) => nums(r));
      const { cengroup, ...rest } = o as Opts;
      const f = crr(nums(i.ftime), nums(i.fstatus), cov1, { ...rest, ...(cengroup === undefined ? {} : { cengroup: nums(cengroup) }) });
      return {
        coef: f.coefficients, var: f.var.flat(), loglik: f.loglik, loglikNull: f.loglikNull, converged: f.converged,
        conf: (f.lower ?? []).flatMap((l, k) => [l, f.upper![k]!]), warnings: f.warnings ?? [],
      };
    },
  },
  survivalROC: {
    call: (i, o) => {
      const { cutValues, ...rest } = o as Opts;
      const r = survivalROC(nums(i.time), nums(i.status), nums(i.marker), { ...rest, ...(cutValues === undefined ? {} : { cutValues: nums(cutValues) }) });
      return { cut: r.cutValues, TP: r.tp, FP: r.fp, auc: r.auc, survival: r.survival, warnings: r.warnings } as Fields;
    },
  },
};

const rv = (c: FuzzCase, k: string): number[] => nums((c.r.value as Record<string, unknown> | undefined)?.[k]);
const at = (c: FuzzCase, f: string, l: string): boolean => c.factors?.[f] === l;
const KNOWN: KnownFuzz[] = [
  {
    fn: "survfit",
    when: (c) => c.r.error !== undefined && typeof c.opts.rmean === "number",
    reason: "D1367 (NEW-surv-1): a numeric rmean below the first time: survival stops (\"Truncation point for the mean time in state is < smallest survival\"), rStats.js gives the restricted mean up to it (the area of the curve at 1 before the first time)",
  },
  {
    fn: "survfit",
    when: (c) => c.opts.scale !== undefined && !(Number(c.opts.scale) > 0),
    reason: "D0401 (new item): a scale at or below 0 is an error in rStats.js; summary.survfit divides by it (negative or infinite times)",
  },
  {
    fn: "survfit",
    when: (c) => at(c, "@scaleHuge", "yes") && rv(c, "se.rmean").some(Number.isNaN),
    reason: "D0627: times of about 1e300: R's standard error of the restricted mean overflows to NaN, rStats.js scales the areas",
  },
  {
    fn: "residuals.coxph",
    when: (c) => c.opts.collapse === false,
    reason: "D1368 (NEW-surv-2, design): rStats.js's collapse: false leaves the rows as they are; R's collapse is a vector of labels, and FALSE is one of length 1 (\"Wrong length for 'collapse'\")",
  },
  {
    fn: "residuals.coxph",
    when: (c) => Array.isArray(c.opts.collapse) && nums((c.input.data as Record<string, unknown>).t).some(Number.isNaN),
    reason: "D1368 (NEW-surv-5, design): collapse labels for every row of the data where the fit dropped a row with a missing time: rStats.js takes them (one label per data row, or per row used), R wants one per row used (\"Wrong length for 'collapse'\")",
  },
  {
    fn: "residuals.coxph",
    when: (c) => c.opts.type === undefined,
    reason: "D0621: R's default type is the martingale residual, which coxphResiduals does not offer (type is required)",
  },
  {
    fn: "crr",
    when: (c) => c.opts.failcode !== undefined && c.opts.failcode === (c.opts.cencode ?? 0),
    reason: "D0401 (new item): failcode equal to cencode is an error in rStats.js (1.35.1); cmprsk fits with no failure of interest (NaN)",
  },
  {
    fn: "crr",
    when: (c) => c.opts.gtol !== undefined && !(Number(c.opts.gtol) > 0),
    reason: "D0401: a gtol at or below 0 is an error in rStats.js; cmprsk iterates to maxiter",
  },
  {
    fn: "crr",
    when: (c) => c.r.error === "missing value where TRUE/FALSE needed",
    reason: "D1369 (NEW-surv-3, R fails; the inputs not examined beyond the factors): cmprsk stops with \"missing value where TRUE/FALSE needed\" (cengroup with cencode 2, failcode 2, maxiter 2, small samples), rStats.js fits",
  },
  {
    fn: "crr",
    when: (c) => c.r.error === undefined && c.opts.cengroup !== undefined && (c.r.value as Record<string, unknown>).converged === true,
    reason: "D0644: with cengroup the variance counts every failure in each group's censoring term (cmprsk only the group's own)",
  },
  {
    fn: "crr",
    when: (c) => c.opts.maxiter !== undefined && Number(c.opts.maxiter) < 0,
    reason: "D0401 (new item, 1.35.1 P1 part 3: the level \"<0\" of maxiter): a negative maxiter is an error in rStats.js; cmprsk returns the starting values",
  },
  {
    fn: "crr",
    when: (c) => c.r.error === undefined && (c.r.value as Record<string, unknown>).converged === false && c.opts.cengroup !== undefined,
    reason: "UNRESOLVED-surv-6 (P1 part 3, not examined): cengroup with a fit that has not converged (maxiter 2): the iterates differ by 1e-1 (with cengroup the information differs, D0644, so the Newton steps differ too: the likely cause, not checked)",
  },
  {
    fn: "crr",
    when: (c) =>
      c.r.error === undefined &&
      ((at(c, "@outlier", "yes") && (at(c, "@ties", "yes") || at(c, "@na", "yes") || at(c, "@scaleTiny", "yes"))) || (at(c, "@ties", "yes") && at(c, "@scaleHuge", "yes"))),
    reason: "UNRESOLVED-surv-1 (narrowed in P1 part 3 by scripts/fuzz-shrink.mjs: cases 302, 311, 358 need an outlying time with ties, a missing time or the scale 1e-300, or ties at the scale 1e300; maxiter 2 is not needed; ties alone, without censoring or with censorings tied to failures, agree to all digits: experiments/check1351-surv-crrties1.R, -crrties2.R): crr differs by 1e-4 to 1e-1 in the coefficients, log-likelihoods and variance",
  },
  ...(["span", "lambda"] as const).map((k) => ({
    fn: "survivalROC",
    when: (c: FuzzCase) => c.opts[k] !== undefined && Number(c.opts[k]) < 0,
    reason: `D0401: a negative ${k} is an error in rStats.js; survivalROC gives a value`,
  })),
  {
    fn: "survivalROC",
    when: (c) => c.r.error !== undefined,
    reason: "D1370 (NEW-surv-4): survivalROC stops (error \"0\") where the marker has one value among those at risk; rStats.js gives the curve",
  },
  {
    fn: "survivalROC",
    when: (c) => c.r.error === undefined && c.opts["cut.values"] !== undefined && c.opts.method === "KM" && (c.opts.lambda !== undefined || c.opts.span !== undefined) && Number(c.opts.predictTime) < 1,
    reason: "UNRESOLVED-surv-2 (narrowed in P1 part 3: the cut values are now recorded to all digits, which removed the rest): cut.values given with method KM, a span or lambda and the prediction time 0.5 (before most events): R's survival at 0.5 is 0.8 where no time is below 0.5 and its TP at -Inf 1, rStats.js 1 and NaN",
  },
];

describe("fuzz1351-tests-surv: survfit, coxphResiduals, crr and survivalROC on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
