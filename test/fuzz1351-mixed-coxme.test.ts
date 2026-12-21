// coxme's fits, their predictions and anova on covering arrays of their options and the input axes (1.35.1 P3, the
// mixed area's functions not yet compared; briefs/check-1.35.1.ja.md; experiments/fuzz1351-mixed-coxme.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-mixed-coxme.json; experiments/check1351-mcoxme-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { coxme, coxmeAnova, coxmePredict, type CoxmeResult } from "../src/entries/mixed.js";
import { coxph } from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-mixed-coxme";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "S", "I"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** The fit as the experiment records it (fitvalue: the variances of VarCorr's diagonals, ranef by term, n as R's (events, rows)) */
const fitFields = (f: CoxmeResult): Fields => ({
  names: f.coefNames, coefficients: f.coefficients, vcov: f.vcov.flat(), variance: f.varCorr.flatMap((v) => v.variance),
  loglik: f.loglik, df: f.df, ranef: f.ranef.flatMap((r) => r.values.map((row) => row[0]!)), lp: f.linearPredictors, n: [f.nevent, f.n], warnings: f.warnings,
});
/** R's options as rStats.js's: vfixed and vinit one number per term, sparse c(1e6, 0.02) as false, control's iter.max */
function coxmeOptions(o: Any): Any {
  const out: Any = { ...o };
  if (o.vfixed !== undefined) out.vfixed = nums(o.vfixed);
  if (o.vinit !== undefined) out.vinit = nums(o.vinit);
  if (o.sparse !== undefined) out.sparse = nums(o.sparse)[0]! >= 1e6 ? false : nums(o.sparse);
  if (o.control !== undefined) out.control = { iterMax: Number(o.control["iter.max"]) };
  return out;
}
/** R's warning about the tightened optimiser of the experiment (reltol 1e-13 below coxme's inner eps), not the call's */
const TIGHT_WARNING = /^For numerical accuracy, eps \(tolerance for an inner loop\) should be < the relative tol/;
const prepareR = (c: FuzzCase) => ({ ...c.r, warnings: c.r.warnings.filter((w) => !TIGHT_WARNING.test(w)) });

const CALLS: Record<string, FuzzCall> = onceEach({
  coxme: {
    call: (i, o: Any) => fitFields(coxme(i.formula, frame(i.data), coxmeOptions(o))),
    prepareR,
    keepStrings: true,
  },
  "predict.coxme": {
    call: (i) => {
      const f = coxme(i.formula, frame(i.data));
      return { type: i.type ?? "lp", fit: coxmePredict(f, i.type ?? "lp"), loglik: f.loglik, warnings: f.warnings };
    },
    prepareR,
  },
  "anova.coxme": {
    call: (i) => {
      const data = frame(i.data);
      const f = coxme(i.formula, data);
      const a = i.small === undefined ? coxmeAnova(f) : coxmeAnova(/\|/.test(i.small) ? coxme(i.small, data) : coxph(i.small, data), f);
      const several = i.small !== undefined;
      return {
        rowNames: a.rows.map((r) => r.name), colNames: ["loglik", "Chisq", "Df", several ? "P(>|Chi|)" : "Pr(>|Chi|)"],
        loglik: a.rows.map((r) => r.loglik), Chisq: a.rows.map((r) => r.chisq), Df: a.rows.map((r) => r.df),
        [several ? "P(>|Chi|)" : "Pr(>|Chi|)"]: a.rows.map((r) => r.pValue), fitLoglik: f.loglik, warnings: a.warnings,
      };
    },
    prepareR,
  },
});

// ---- the known differences ----
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
function jsResult(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
}
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return String(e);
  }
};
/** The integrated partial likelihood of the fit (R's loglik[2]): rStats.js's less R's, relative to max(1, |R's|) */
function iplGap(c: FuzzCase, at = 1): number {
  const js = jsResult(c);
  const key = c.fn === "anova.coxme" ? "fitLoglik" : "loglik";
  const r = nums(rValue(c)[key])[at];
  const j = (js?.[key] as number[] | undefined)?.[at];
  return r === undefined || j === undefined ? NaN : (j - r) / Math.max(1, Math.abs(r));
}
/** rStats.js's fit is better: a higher IPL, or the same IPL (to 1e-9) and a higher penalized likelihood (R's inner
 * Newton stopped short at the estimated variance) */
const jsBetter = (c: FuzzCase): boolean => iplGap(c) > 1e-11 || (Math.abs(iplGap(c)) <= 1e-9 && iplGap(c, 2) > 1e-9);
const relGap = (a: number, b: number): number => (a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : Math.abs(a - b) / Math.max(1, Math.abs(b)));
/** The largest gap of the compared numbers (relative above 1, absolute below; Infinity: a length, NaN in one) */
function maxGap(c: FuzzCase): number {
  const js = jsResult(c);
  if (js === undefined || c.r.value === undefined) return Infinity;
  let g = 0;
  for (const [k, rv] of Object.entries(rValue(c))) {
    if (k === "names" || k === "type" || k === "rowNames" || k === "colNames") continue;
    const a = [js[k]].flat() as number[];
    const b = nums(rv);
    if (a.length !== b.length) return Infinity;
    b.forEach((v, j) => (g = Math.max(g, Number.isNaN(v) !== Number.isNaN(a[j]!) ? Infinity : relGap(a[j]!, v))));
  }
  return g;
}
/** coxme's sparse approximation in use: given (not R's c(1e6, ...), which turns it off) or by default with 50 groups */
const sparseOn = (c: FuzzCase): boolean => {
  const s = c.opts.sparse === undefined ? undefined : nums(c.opts.sparse);
  return s === undefined ? new Set([c.input.data.S].flat()).size >= 50 : s[0]! < 1e6;
};
const iterLimit = (c: FuzzCase): number | undefined => {
  const it = (c.opts.control as Any)?.["iter.max"];
  return it === undefined ? undefined : Math.trunc(Number(it));
};
const ITER_LIMIT = "D1088 (NEW-mcoxme-1, design, experiments/check1351-mcoxme-probe1.txt): control.iterMax (R's iter.max) of 0 to 4: both stop the final fit at the estimated variances after that many Newton-Raphson iterations (0: the coefficients 0, the same PPL as R to all digits), and neither limits the search over the variances by it; R's search runs a fixed count of inner iterations and its final fit starts from its first coxph fit's coefficients (after 1 iteration R's beta is 0.2237, rStats.js's from 0 is 0.2110), and R's inner iterations stop at a relative change of 1e-8 of the PPL (it may have converged at 2 where rStats.js warns that it ran out)";
const FIT_BETTER = "D0864, D0865: rStats.js's integrated partial likelihood is higher than R's (R's optim stops before the maximum even with reltol 1e-13, or at a small positive variance where the maximum is at 0), or the same and its penalized likelihood higher (R's inner Newton stopped short at the variance): the variances, coefficients and what follows differ";
const TINY_WARNING = "D0351's kind: a covariate at 1e-300: R's inner Cox fit warns \"Loglik converged before variable 1 ; coefficient may be infinite\" (its absolute tolerance), rStats.js fits the covariate rescaled without the warning; the numbers agree within 1e-6";
const SPARSE_TOL = "D0864, D0866 (experiments/check1351-mcoxme-probe2.txt): with coxme's sparse approximation R's IPL at a given variance is off by up to 2e-7 (relative) from rStats.js's (R's inner Newton with the sparse information stops at its tolerance); with sparse off both agree to all printed digits; the variances within 2e-5, the rest within 1e-3";
const R_FAILS = "D1089 (NEW-mcoxme-2, r-fails): coxme stops (\"No starting estimate was successful\" with weights near 1e8, \"missing value where TRUE/FALSE needed\"); rStats.js fits";
const INFINITE = "D1090 (NEW-mcoxme-3, both stop on the way to infinity; 1.35.1 P4, experiments/check1351-mcoxme-probe2.txt): a partial likelihood monotone in a fixed effect (x constant but for one outlier, a level of A whose subjects all fail first): both warn \"Loglik converged before variable j ; coefficient may be infinite.\" for the same j and agree on the integrated partial likelihood (1e-6), but stop that coefficient at other points (R where its relative change of the log-likelihood is below 1e-8, rStats.js at its own rule), so it, its variance, the linear predictors, the predictions and the penalized likelihood differ; rStats.js may add that the maximisation over the variances did not converge (the criterion is flat there). Before P4 rStats.js's fit was an error (\"the penalized information is numerically singular\")";
const WEIGHTS_SINGULAR = "D1091 (NEW-mcoxme-4, design; split from NEW-mcoxme-3 in 1.35.1 P4): case weights so large that the partial likelihood's information is 1e16 times the penalty's: the penalty's eigenvalue 1 in the directions the partial likelihood leaves free is lost to the rounding, rStats.js's fit is an error (\"the penalized information is numerically singular\"), R's integrated partial likelihood is NaN (and a variance Inf)";
/** The variables of the warning "Loglik converged before variable j", or undefined without it */
const infiniteVars = (ws: readonly string[] | undefined): string | undefined => ws?.map((w) => /Loglik converged before variable +([0-9,]+) ;/.exec(w)?.[1]).find((v) => v !== undefined);
const CONTRASTS_ABSENT = "design: coxme has no contrasts argument (the experiment gives A the contrasts attribute contr.sum); rStats.js's contrasts option for a factor not in the formula warns as R's lm and glm do (\"variable 'A' is absent, its contrast will be ignored\")";
const FNS = Object.keys(CALLS);
const KNOWN: KnownFuzz[] = [
  { fn: "coxme", when: (c) => c.opts.contrasts !== undefined && !/\bA\b/.test(c.input.formula) && ((jsResult(c)?.warnings as string[] | undefined) ?? []).some((w) => /variable 'A' is absent/.test(w)), reason: CONTRASTS_ABSENT },
  // (predict.coxme's cases of these two do not differ on Linux's x86_64 (1.35.1's CI): optional there)
  ...["coxme", "predict.coxme"].map((fn) => ({ fn, when: (c: FuzzCase) => rError(/No starting estimate was successful|missing value where TRUE\/FALSE needed/)(c) && jsError(c) === "", ...(fn === "predict.coxme" ? { optional: true } : {}), reason: R_FAILS })),
  ...FNS.map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "scaleTiny") && c.r.warnings.some((w) => /Loglik converged before variable/.test(w)) && maxGap(c) <= 1e-6, reason: TINY_WARNING })),
  ...["coxme", "predict.coxme"].map((fn) => ({ fn, when: (c: FuzzCase) => { const r = infiniteVars(c.r.warnings); return r !== undefined && r === infiniteVars(jsResult(c)?.warnings as string[] | undefined) && Math.abs(iplGap(c)) <= 1e-6; }, ...(fn === "predict.coxme" ? { optional: true } : {}), reason: INFINITE })),
  { fn: "coxme", when: (c: FuzzCase) => has(c, "weightsExtreme") && has(c, "outlier") && c.r.error === undefined && !Number.isNaN(nums((rValue(c).loglik ?? []) as string[])[1]) && /penalized information is numerically singular/.test(jsError(c)), optional: true, reason: "Linux only (1.35.1's CI, Node 22 on x86_64; on macOS arm64 the fit returns, R's run out of iterations): weights near 1e8 with an outlier and an offset (case 16): the partial likelihood's information is near the rounding of the penalty, and on Linux the final fit's factor is singular (D1091's kind; R's fit ran out of iterations)" },
  ...["coxme"].map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "weightsExtreme") && /penalized information is numerically singular/.test(jsError(c)) && Number.isNaN(nums((rValue(c).loglik ?? rValue(c).fitLoglik) as string[])[1]), reason: WEIGHTS_SINGULAR })),
  { fn: "coxme", when: (c) => { const it = iterLimit(c); return it !== undefined && it >= 0 && it <= 4; }, reason: ITER_LIMIT },
  ...FNS.map((fn) => ({ fn, when: jsBetter, reason: FIT_BETTER })),
  ...["coxme", "predict.coxme"].map((fn) => ({ fn, when: (c: FuzzCase) => sparseOn(c) && Math.abs(iplGap(c)) <= 2e-7 && maxGap(c) <= 1e-3, reason: SPARSE_TOL })),
];

describe("fuzz1351-mixed-coxme: coxme, its predictions and anova, on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
