// The calls and the known differences of the comparison of experiments/fuzz1351-mixed-clmm.R with R, shared by its
// test files test/fuzz1351-mixed-clmm*.test.ts (split to stay under 40 s alone).
//
// ordinal's clmm and the summary, vcov and anova of its fits on covering arrays of their options and the input axes
// (1.35.1 P3, the mixed area's functions not yet compared; briefs/check-1.35.1.ja.md; experiments/fuzz1351-mixed-clmm.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-mixed-clmm.json; experiments/check1351-mclmm-log.md). See
// test/helpers/fuzz.ts.
import { clmm, clmmAnova, clmmSummary, clmmVcov, type ClmmResult } from "../../src/entries/mixed.js";
import { clm } from "../../src/entries/regression.js";
import type { DataFrame } from "../../src/models/modelFrame.js";
import { camelOptions, checkFuzzPart, checkFuzzParts, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./fuzz.js";
import type { Fields } from "./degenerate.js";

export const EXP = "fuzz1351-mixed-clmm";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "S", "I", "r"]);
/** A recorded data frame (numbers as R's strings; the factors as strings, R's NA as null) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]).map((s) => (s === "NA" ? null : s)) : nums(v);
  return out;
}
/** The fit as the experiment records it (fitvalue) */
const fitFields = (f: ClmmResult): Fields => ({
  names: f.coefNames, coefficients: f.coefficients, stDev: f.stDev, logLik: f.logLik, edf: f.edf, nobs: f.nobs, AIC: f.aic,
  BIC: f.bic, fitted: f.fittedValues, ranef: f.ranef.flatMap((r) => r.columns.flatMap((_, j) => r.values.map((row) => row[j]!))), warnings: f.warnings,
});
/** A table of rows, columns and values as the fields rowNames, colNames, table (by row) */
const tab = (rows: string[], cols: string[], values: number[][]): Fields => ({ rowNames: rows, colNames: cols, table: values.flat() });
/**
 * R's warnings of ordinal's inner updates of the random effects (each with its iteration number: "step factor reduced
 * below minimum when updating the random effects at iteration 39", "iteration limit reached when updating the random
 * effects", "Non finite negative log-likelihood at iteration 30"): the trace of its search, not about the result; left
 * out of R's warnings (the fits are compared by their numbers)
 */
const INNER = /^(step factor reduced below minimum when updating\s+the random effects|iteration limit reached when updating the random effects|Non finite negative log-likelihood)\s+at iteration \d+$/;
const prepareR = (c: FuzzCase) => ({ ...c.r, warnings: c.r.warnings.filter((w) => !INNER.test(w)) });
/**
 * NEW-mclmm-1 (r-bug, experiments/check1351-mclmm-probe3.txt): R's clmm with one scalar random term fits the cloglog
 * model for link "loglog" and the loglog model for "cloglog" (its clm does not: at a standard deviation near 0 R's
 * clmm with "loglog" is the cloglog formula's value to 8 digits; with two terms R's links are right: case 222's
 * log-likelihood at R's estimates is rStats.js's cloglog value to 1e-10). So R's clmm with one scalar term and one of
 * the two links is compared with rStats.js's with the other
 */
const SWAP: Record<string, string> = { loglog: "cloglog", cloglog: "loglog" };
const scalarTerm = (formula: string): boolean => (formula.match(/\|/g) ?? []).length === 1;
const clmmLink = (link: string | undefined, formula: string): string | undefined => (link === undefined || !scalarTerm(formula) ? link : (SWAP[link] ?? link));
const postFit = (i: Any): ClmmResult => clmm(i.formula, frame(i.data), { link: clmmLink(i.link, i.formula) as Any });

export const CALLS: Record<string, FuzzCall> = onceEach({
  clmm: {
    call: (i, o: Any) => fitFields(clmm(i.formula, frame(i.data), { ...o, ...(o.link === undefined ? {} : { link: clmmLink(o.link, i.formula) }) })),
    prepareR,
  },
  "summary.clmm": {
    call: (i) => {
      const f = postFit(i);
      const s = clmmSummary(f);
      return { ...tab(s.rows, s.columns, s.values), stDev: f.stDev, logLik: f.logLik, warnings: s.warnings };
    },
    prepareR,
  },
  "vcov.clmm": {
    call: (i) => {
      const f = postFit(i);
      const v = clmmVcov(f);
      return { ...tab(v.rows, v.columns, v.values), logLik: f.logLik, warnings: [...new Set([...f.warnings, ...v.warnings])] };
    },
    prepareR,
  },
  "anova.clmm": {
    call: (i) => {
      const data = frame(i.data);
      const f = clmm(i.formula, data, { link: clmmLink(i.link, i.formula) as Any });
      // (R's clm takes the link as given: NEW-mclmm-1 is clmm's)
      const f0 = /\|/.test(i.small) ? clmm(i.small, data, { link: clmmLink(i.link, i.small) as Any }) : clm(i.small, data, { link: i.link });
      const a = clmmAnova(f0, f);
      return { ...tab(a.rows, a.columns, a.values), logLik: f.logLik, warnings: [...new Set([...f0.warnings, ...f.warnings, ...a.warnings])] };
    },
    prepareR,
    // (R's row names are the expressions of anova's arguments, GM0 and GM1 in the experiment)
    options: { skip: ["rowNames"] },
  },
});

// ---- the known differences ----
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const units = (c: FuzzCase): boolean => ["offset", "scaleHuge", "scaleTiny", "pow2"].some((a) => has(c, a));
function jsResult(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return String(e);
  }
};
/** The fit's log-likelihood: rStats.js's less R's, relative to max(1, |R's|) */
function llGap(c: FuzzCase): number {
  const r = nums(rValue(c).logLik)[0];
  const j = jsResult(c)?.logLik as number | undefined;
  return r === undefined || j === undefined ? NaN : (j - r) / Math.max(1, Math.abs(r));
}
const FIT = "D0853, D0861: rStats.js iterates clmm to the optimum (its log-likelihood higher than R's, or the same to 1e-8): R's nlminb stops near 1e-5 and its covariance comes from a numerical Hessian at its stopping point (standard errors off in the second digit, more where R warns that there are as many random effects as rows); a variance at its bound 0 is left out of the covariance with rStats.js's warning (R's silently)";
const R_SCALE = "D0854's kind: x at 1e300, 1e-300, 2^-20 times or 1e8 plus its values: R's clmm stops (\"infinite or missing values in 'x'\", \"non-finite likelihood at starting value\", nlminb's errors) where rStats.js fits the scaled columns";
const R_FAILS = "NEW-mclmm-2 (r-fails): R's clmm stops (nlminb \"terminated with an error\" or \"failed to converge\", \"non-finite likelihood at starting value\", \"non-conformable arguments\") on degenerate data (few rows, extreme or zero weights, a constant x, a variance at 0); rStats.js returns a fit";
const R_START = "NEW-mclmm-3 (r-fails): R's clmm with two random terms refuses a numeric start (\"is.list(start) && length(start) == 2 is not TRUE\") although its help gives start as c(alpha, beta, tau); rStats.js takes it";
const R_LEVELS = "design: R's clmm requires more than two levels of each grouping factor (\"all(sapply(gfl, nlevels) > 2) is not TRUE\"); rStats.js fits two (here a group of the smallN data left with its rows missing, or items with two levels)";
const R_VCOV = "D0861's kind: R's vcov of a clmm fit with a variance at 0 or an indefinite numerical Hessian stops (\"Cannot compute vcov: Hessian is not positive definite\", \"non-finite values in Hessian\"); rStats.js leaves the variance at its bound out and gives the covariance";
const roundedAGQ = (c: FuzzCase): number | undefined => {
  const v = c.opts.nAGQ;
  if (v === undefined) return undefined;
  const x = Number(v), r = Math.round(x);
  return Math.abs(x - Math.trunc(x)) === 0.5 && r % 2 !== 0 ? r - 1 : r;
};
const AGQ_M1 = "design (experiments/check1351-mclmm-probe1.txt): nAGQ -1 is a RangeError; R's non-adaptive rule with one point does not depend on the variance, which stays at its start (sd 1, logLik -45.94 against the Laplace fit's -41.45)";
const AGQ_ZERO = "design (experiments/check1351-mclmm-probe1.txt): R rounds nAGQ (0.5 to 0) and takes 0 as the Laplace approximation for one term, but refuses it for two (\"Quadrature methods are not available with more than one random effects term\"); rStats.js takes 0 as the Laplace approximation for any terms";
export const KNOWN: KnownFuzz[] = [
  { fn: "clmm", when: (c) => roundedAGQ(c) === -1 && /'nAGQ' must be/.test(jsError(c)) && c.r.error === undefined, reason: AGQ_M1 },
  { fn: "clmm", when: (c) => roundedAGQ(c) === 0 && rError(/Quadrature methods are not available with more than one random effects term/)(c) && jsError(c) === "", reason: AGQ_ZERO },
  ...Object.keys(CALLS).map((fn) => ({ fn, when: (c: FuzzCase) => llGap(c) >= -1e-8, reason: FIT })),
  ...Object.keys(CALLS).map((fn) => ({ fn, when: (c: FuzzCase) => units(c) && rError(/infinite or missing values in 'x'|non-finite likelihood at starting value|Non-finite log-likelihood at starting value|optimizer nlminb/)(c) && jsError(c) === "", reason: R_SCALE })),
  { fn: "clmm", when: (c: FuzzCase) => rError(/optimizer nlminb|non-finite likelihood at starting value|Non-finite log-likelihood at starting value|non-conformable arguments/)(c) && jsError(c) === "", reason: R_FAILS },
  { fn: "clmm", when: (c) => rError(/is.list\(start\) && length\(start\) == 2/)(c) && jsError(c) === "", reason: R_START },
  ...Object.keys(CALLS).map((fn) => ({ fn, when: (c: FuzzCase) => rError(/all\(sapply\(gfl, nlevels\) > 2\)/)(c) && jsError(c) === "", reason: R_LEVELS })),
  { fn: "vcov.clmm", when: (c) => rError(/Cannot compute vcov|cannot compute vcov/)(c) && jsError(c) === "", reason: R_VCOV },
];


/**
 * The parts of the comparison, each under 40 s alone: clmm's arrays in two, with case 60 apart (a cauchit fit of two
 * terms with a weight of 1e8, 33 s: L-BFGS-B takes 886 evaluations; R's nlminb fails), largeN's four cases in two
 */
const largeN = (c: FuzzCase): boolean => (c.axes ?? []).includes("largeN");
const firstSets = (c: FuzzCase): boolean => c.set === 1354201;
const slow = (c: FuzzCase): boolean => c.seed === 1660870440;
export const PARTS: readonly FuzzPart[] = [
  { name: "fit", fns: ["clmm"], select: (c) => !largeN(c) && !slow(c) && firstSets(c) },
  { name: "fit2", fns: ["clmm"], select: (c) => !largeN(c) && !slow(c) && !firstSets(c) },
  { name: "fit-slow", fns: ["clmm"], select: slow },
  { name: "post", fns: ["summary.clmm", "vcov.clmm"], select: (c) => !largeN(c) },
  { name: "anova", fns: ["anova.clmm"], select: (c) => !largeN(c) },
  { name: "large", fns: ["clmm", "summary.clmm"], select: largeN },
  { name: "large2", fns: ["vcov.clmm", "anova.clmm"], select: largeN },
];
/** The known differences of clmm met only in the part fit2 (by their reasons) */
const FIT2_OWNED = new Set<string>([]);
/** The part that checks a known difference for staleness: the first part of its function, or fit2 */
export const ownerOf = (k: KnownFuzz): string => (k.fn === "clmm" && FIT2_OWNED.has(k.reason) ? "fit2" : PARTS.find((p) => p.fns.includes(k.fn))!.name);
/** The comparison of one part (checkFuzz's counts) */
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);

export { checkFuzzParts };
