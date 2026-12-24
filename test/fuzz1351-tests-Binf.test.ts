// lm.influence, dfbeta, dfbetas and influence.measures of lm and glm fits on covering arrays of the input axes (1.35.1
// P3v, the tests area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Binf.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Binf.json). R's influence.measures table is compared as its columns
// (dfb.*, dffit, cov.r, cook.d, hat) by rows, and its flags. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import {
  glmDfbeta, glmDfbetas, glmInfluence, glmInfluenceMeasures, lmDfbeta, lmInfluence, lmInfluenceMeasures, type InfluenceMeasures, type LmInfluence,
} from "../src/models/influenceMeasures.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Binf";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The fit of a case */
function fit(i: Any, glmFit: boolean): Any {
  const d = i.data;
  const data = { y: nums(d.y), x1: nums(d.x1), x2: nums(d.x2), g: [d.g].flat() as string[] };
  return glmFit ? glm(i.formula, data, { family: i.family }) : lm(i.formula, data);
}
/** The warnings of a case: glm's of its fit (R records glm.fit's while fitting); lm's fit gives none in R */
const fitWarnings = (f: Any, glmFit: boolean): string[] => (glmFit ? [...f.warnings] : []);
const influence = (r: LmInfluence, w: string[]): Any => ({ hat: r.hat, coefficients: r.coefficients.flat(), sigma: r.sigma, wtRes: r.wtRes, warnings: w });
const measures = (r: InfluenceMeasures, w: string[]): Any => {
  const rows = r.hat.map((_, i) => [...r.dfbetas[i]!, r.dffit[i]!, r.covRatio[i]!, r.cookD[i]!, r.hat[i]!]);
  const f = r.isInfluential;
  const flags = r.hat.map((_, i) => [...f.dfbetas[i]!, f.dffit[i], f.covRatio[i], f.cookD[i], f.hat[i]]);
  return {
    infmat: rows.flat(),
    isInf: flags.flat().map((v) => (v === null ? "NA" : v)),
    colnames: [...r.names.map((n) => `dfb.${n === "(Intercept)" ? "1_" : n.slice(0, 4)}`), "dffit", "cov.r", "cook.d", "hat"],
    warnings: w,
  };
};
/** A call on the case's fit */
const on = (glmFit: boolean, g: (f: Any, w: string[]) => Any): FuzzCall => ({
  call: (i) => {
    const f = fit(i, glmFit);
    return g(f, fitWarnings(f, glmFit));
  },
});

const CALLS: Record<string, FuzzCall> = {
  "lm.influence": on(false, (f, w) => influence(lmInfluence(f), w)),
  dfbeta: on(false, (f, w) => ({ value: lmDfbeta(f).flat(), warnings: w })),
  "influence.measures": on(false, (f, w) => measures(lmInfluenceMeasures(f), w)),
  "glm.influence": on(true, (f, w) => influence(glmInfluence(f), w)),
  "glm.dfbeta": on(true, (f, w) => ({ value: glmDfbeta(f).flat(), warnings: w })),
  "glm.dfbetas": on(true, (f, w) => ({ value: glmDfbetas(f).flat(), warnings: w })),
  "glm.influence.measures": on(true, (f, w) => measures(glmInfluenceMeasures(f), w)),
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
/** Whether the squares of a sample's deviations overflow or underflow in doubles (D0275) */
function squaresOut(v: readonly number[]): boolean {
  if (v.length < 2) return false;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  if (!Number.isFinite(m)) return true;
  return v.some((t) => !Number.isFinite((t - m) ** 2) || (t !== m && (t - m) ** 2 < 2 ** -1022));
}
/** The variable the axes were applied to: lm's response, glm's covariate x1 */
const axisVar = (c: FuzzCase): number[] => finite(c.fn.startsWith("glm.") ? c.input.data.x1 : c.input.data.y);
const constant = (v: readonly number[]): boolean => v.every((t) => t === v[0]);
/** A spread below 1e-6 of the size (1e8 plus values of a few units): an ill-conditioned column */
const offsetIll = (v: readonly number[]): boolean => {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return !constant(v) && Math.sqrt(v.reduce((a, t) => a + (t - m) ** 2, 0) / v.length) < 1e-6 * Math.abs(m);
};
/** rStats.js's fit of the case (also for the checks) */
const fitOf = (c: FuzzCase): Any => fit(c.input, c.fn.startsWith("glm."));
/** The lm fit is exact (the residual sum of squares at rounding level, D0975) or leaving a row out makes it so */
const exactLm = (c: FuzzCase): boolean => {
  if (c.fn.startsWith("glm.")) return false;
  const f = fitOf(c);
  const y = finite(c.input.data.y);
  return constant(y) || f.rss <= 1e-24 * y.reduce((a, t) => a + t * t, 0) || f.dfResidual <= 1;
};
/** A row of leverage 1 (D0893) or one residual degree of freedom (D0892), and only sigma or the measures that need it differ */
const hatOneOrDf1 = (c: FuzzCase): boolean => {
  const f = fitOf(c);
  const h = lmInfluenceHat(c, f);
  return f.dfResidual === 1 || h.some((v) => v > 1 - 1e-10);
};
function lmInfluenceHat(c: FuzzCase, f: Any): number[] {
  return (c.fn.startsWith("glm.") ? glmInfluence(f) : lmInfluence(f)).hat;
}
const jsOf = (c: FuzzCase): Any => CALLS[c.fn]!.call(c.input, c.opts);
const safe = (g: (c: FuzzCase) => boolean) => (c: FuzzCase): boolean => {
  try {
    return g(c);
  } catch {
    return false;
  }
};

const LM = ["lm.influence", "dfbeta", "influence.measures"];
const KNOWN: KnownFuzz[] = Object.keys(CALLS).flatMap((fn): KnownFuzz[] => [
  ...(["glm.influence.measures", "glm.dfbeta"].includes(fn) ? [{ fn, when: (c: FuzzCase) => /^no valid set of coefficients/.test(c.r.error ?? ""), reason: "(1.49.2) D1013: R's glm stops (\"no valid set of coefficients has been found\"); rStats.js's glm finds the maximum from another start" }] : []),
  { fn, when: (c) => squaresOut(axisVar(c)), reason: "D0275: lm and glm on data around 1e±150 and beyond: R's squares overflow or underflow (coefficients' changes 0 or 1e285, NaN measures); rStats.js scales (check: the squares of the varied variable's deviations leave the doubles)" },
  ...(LM.includes(fn) ? [{ fn, when: (c: FuzzCase) => exactLm(c), reason: "D0975, D0892: an exact fit (a constant response, or the residual sum of squares at rounding level) or one residual degree of freedom: the measures are ratios of rounding residue in R; rStats.js's residue is 1e-32 (sigma(i) NaN or 0) (check: the fit's rss or residual df)" }] : []),
  ...(["glm.influence", "glm.dfbeta", "glm.dfbetas", "glm.influence.measures"].includes(fn) ? [{ fn, when: hatOneOrDf1, reason: "D0893, D0892: a row of leverage 1 (a factor level or covariate value met once): rStats.js's sigma(i) is s, R's sqrt(d / (d - 1)) s, and the measures that need it follow; with one residual degree of freedom rStats.js's are NaN (check: a leverage of 1 or one residual df)" }] : []),
  ...(fn === "glm.dfbeta" || fn === "glm.influence.measures" ? [{ fn, when: (c: FuzzCase) => offsetIll(axisVar(c)), reason: "D1308 (NEW-Binf-1, ill-conditioned, both inexact): the varied variable is 1e8 plus values of a few units (its spread below 1e-6 of its size): the design (glm) or the residuals (lm) are at the limit of the doubles and R's QR and rStats.js's least squares round differently (check: the spread below 1e-6 of the mean)" }] : []),
  ...(fn === "glm.dfbeta" || fn === "glm.influence.measures"
    ? [
        { fn, when: (c: FuzzCase) => c.r.warnings.some((w) => /fitted probabilities numerically 0 or 1|algorithm did not converge|no observations informative/.test(w)), reason: "D0517: separation or no convergence: the estimates are where the iterations stopped (hat values near 1, dfbeta of 1e14 in R; rStats.js's at its own stopping point) (check: R's glm.fit warning)" },
      ]
    : []),
  ...(fn === "glm.influence" || fn === "glm.dfbeta"
    ? [
        { fn, when: (c: FuzzCase) => constant(axisVar(c)), reason: "D1309 (NEW-Binf-2, r-fails): a constant covariate (aliased with the intercept): R's influence functions of the glm fail (\"NA/NaN/Inf in foreign function call\") or give the leverage-1 sigma; rStats.js leaves the aliased column out (check: x1 constant)" },
      ]
    : []),
  ...(fn === "glm.dfbetas"
    ? [{ fn, when: (c: FuzzCase) => c.r.warnings.length === 0 && (jsOf(c).warnings as string[]).every((w) => /still changing at convergence/.test(w)) && (jsOf(c).warnings as string[]).length > 0, reason: "D0104: separated data: rStats.js warns that the linear predictor was still changing at convergence; R converges without a warning there (check: rStats.js's only warning is that one)" }]
    : []),
]).map((k) => ({ ...k, when: safe(k.when) }));

describe("fuzz1351-tests-Binf: influence diagnostics of lm and glm on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
