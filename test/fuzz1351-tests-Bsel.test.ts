// extractAIC, drop1, add1, step and MASS's stepAIC of lm and glm fits on covering arrays of their options and the input
// axes (1.35.1 P3v, the tests area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bsel.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Bsel.json; sorted in experiments/check1351-bsel-log.md). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { add1, drop1, extractAIC, step, stepAIC, type AddDropTable, type StepResult } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bsel";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The data and start fit of a case */
function dataOf(i: Any): Any {
  const d = i.data;
  return { y: nums(d.y), x1: nums(d.x1), x2: nums(d.x2), x3: nums(d.x3), f: [d.f].flat() as string[] };
}
const fitOf = (i: Any, data: Any): Any => (i.model === "lm" ? lm(i.formula, data) : glm(i.formula, data, { family: i.model }));
/** R's options as rStats.js's: scope.lower and scope.upper (scopeLower, scopeUpper after camelOptions) as scope { lower, upper } */
function options(o: Any): Any {
  const { "scope.lower": l1, "scope.upper": u1, scopeLower: l2, scopeUpper: u2, ...rest } = o;
  const lower = l1 ?? l2;
  const upper = u1 ?? u2;
  const out: Any = { ...rest };
  for (const k of ["k", "scale", "steps"]) if (out[k] !== undefined) out[k] = nums(out[k])[0];
  if (lower !== undefined || upper !== undefined) out.scope = { ...(lower === undefined ? {} : { lower }), ...(upper === undefined ? {} : { upper }) };
  return out;
}
/**
 * R records the warnings of the whole call, the start glm fit's first (each once); an lm fit's own warnings are those
 * of its summary (rStats.js's lm), which R's lm() does not give
 */
const withFit = (fit: Any, w: readonly string[]): string[] => [...new Set([...(fit.family === undefined ? [] : fit.warnings), ...w])];
const table = (fit: Any, t: AddDropTable): Any => ({
  term: t.term, df: t.df, deviance: t.deviance, aic: t.aic,
  ...(t.sumOfSq === undefined ? {} : { sumOfSq: t.sumOfSq }),
  ...(t.statistic === undefined ? {} : { statistic: t.statistic, pValue: t.pValue }),
  warnings: withFit(fit, t.warnings),
});
const path = (fit: Any, s: StepResult): Any => ({
  ...s.anova,
  // (R's coef() keeps the aliased coefficients as NA)
  coef: s.fit.coefficients,
  coefNames: s.fit.coefNames,
  warnings: withFit(fit, s.warnings ?? []),
});

const CALLS: Record<string, FuzzCall> = {
  extractAIC: { call: (i, o) => { const f = fitOf(i, dataOf(i)); return { value: extractAIC(f, options(o)), warnings: withFit(f, []) }; }, keepStrings: true },
  drop1: { call: (i, o) => { const d = dataOf(i); const f = fitOf(i, d); return table(f, drop1(f, d, options(o))); }, keepStrings: true },
  add1: { call: (i, o) => { const d = dataOf(i); const f = fitOf(i, d); return table(f, add1(f, d, options(o))); }, keepStrings: true },
  step: { call: (i, o) => { const d = dataOf(i); const f = fitOf(i, d); return path(f, step(f, d, options(o))); }, keepStrings: true },
  stepAIC: { call: (i, o) => { const d = dataOf(i); const f = fitOf(i, d); return path(f, stepAIC(f, d, options(o))); }, keepStrings: true },
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
const constant = (v: readonly number[]): boolean => v.length > 0 && v.every((t) => t === v[0]);
/** Whether the squares of a sample's deviations overflow or underflow in doubles (D0275) */
function squaresOut(v: readonly number[]): boolean {
  if (v.length < 2) return false;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  if (!Number.isFinite(m)) return true;
  return v.some((t) => !Number.isFinite((t - m) ** 2) || (t !== m && (t - m) ** 2 < 2 ** -1022));
}
/** The variable the axes were applied to: lm's response, glm's covariate x1 */
const axisVar = (c: FuzzCase): number[] => finite(c.input.model === "lm" ? c.input.data.y : c.input.data.x1);
const jsOf = (c: FuzzCase): Any => CALLS[c.fn]!.call(c.input, c.opts);
const safe = (g: (c: FuzzCase) => boolean) => (c: FuzzCase): boolean => {
  try {
    return g(c);
  } catch {
    return false;
  }
};
const SEPARATION = /fitted probabilities numerically 0 or 1|algorithm did not converge|fitted rates numerically 0/;
/** lm on an exact fit: rStats.js's start fit has a residual sum of squares at rounding level (or a constant response) */
const exactLm = (c: FuzzCase): boolean => {
  if (c.input.model !== "lm") return false;
  const y = finite(c.input.data.y);
  const f = fitOf(c.input, dataOf(c.input));
  return constant(y) || f.rss <= 1e-24 * y.reduce((a, t) => a + t * t, 0);
};
/** rStats.js's warnings beyond R's are only its separation warning (D0104), the rest equal */
const onlySeparationWarning = (c: FuzzCase): boolean => {
  const w = (jsOf(c).warnings ?? []) as string[];
  const extra = w.filter((m) => !c.r.warnings.includes(m));
  return extra.length > 0 && extra.every((m) => /still changing at convergence/.test(m)) && c.r.warnings.every((m) => w.includes(m));
};

const KNOWN: KnownFuzz[] = Object.keys(CALLS).flatMap((fn): KnownFuzz[] => [
  { fn, when: (c) => nums(c.opts.scale)[0]! < 0, reason: "D1313 (NEW-Bsel-1, deliberate): a negative scale is an error in rStats.js; R ignores it for lm (the AIC, not Cp) and for extractAIC of a glm, and divides the changes of deviance of glm tables by it (check: scale < 0)" },
  { fn, when: (c) => squaresOut(axisVar(c)), reason: "D0275: data around 1e±150 and beyond: R's sums of squares overflow or underflow (an AIC of Inf, coefficients at the limit); rStats.js scales (check: the squares of the varied variable's deviations leave the doubles)" },
  { fn, when: exactLm, reason: "D0975: an exact lm fit (a constant response, or the residual sum of squares at rounding level): the AIC is the log of rounding residue, -Inf in one and finite in the other (R's step stops with \"AIC is -infinity\") (check: rStats.js's rss at rounding level or y constant)" },
  { fn, when: (c) => c.input.model !== "lm" && c.r.warnings.some((w) => SEPARATION.test(w)), reason: "D0517: separation or no convergence (R's glm.fit warning): the estimates are where the iterations stopped, so the deviances, AIC and the moves of step differ in the last digits or by a move (check: R's glm.fit warning)" },
  { fn, when: onlySeparationWarning, reason: "D0104: separated data: rStats.js warns that the linear predictor was still changing at convergence; R converges without that warning (check: rStats.js's extra warning is only that one)" },
  ...(fn === "drop1" || fn === "add1" ? [{ fn, when: (c: FuzzCase) => c.input.model === "lm" && c.opts.test === "LRT" && c.r.error !== undefined, reason: "D1313 (NEW-Bsel-2, deliberate): test \"LRT\" for an lm fit: rStats.js takes it as \"Chisq\" (as for glm); R's drop1 and add1 for lm accept only \"none\", \"Chisq\" and \"F\" (check: an lm fit, LRT, R's error)" }] : []),
]).map((k) => ({ ...k, when: safe(k.when) }));

describe("fuzz1351-tests-Bsel: model selection on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
