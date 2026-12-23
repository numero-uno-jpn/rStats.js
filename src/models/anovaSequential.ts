// Analysis of variance tables of linear models fitted from a formula: R's anova(fit) (sequential sums of squares),
// anova(fit1, fit2, ...) (comparison of models) and summary(aov(...)) for a fit without Error().
//
// Written for rStats.js (no ported code) from oracle/anova-behaviour.md. The sequential sum of squares of a term is
// the sum of the squared effects (Q'y of the pivoted QR decomposition) of its columns that are not aliased; the
// terms appear in the order of their first column among the columns kept.

import { pf1 } from "../distributions/f.js";
import { ldexp, scaleToUnit } from "../internal/summary.js";
import type { AovStrataFit, AovStratum } from "./aovStrata.js";
import type { LmFormulaResult } from "./lm.js";
import { nestedColumns } from "./estimable.js";
import { scaledTableOf, type ScaledTable } from "./scaledTables.js";
import { reported } from "../internal/warnings.js";
import type { DataUsageResult } from "../internal/dataUsage.js";

/**
 * An analysis of variance table, in the form of R's printed table.
 *
 * @category Linear models and ANOVA
 */
export interface AnovaTable extends DataUsageResult {
  /** R's column names, such as `"Df"`, `"Sum Sq"`, `"Mean Sq"`, `"F value"`, `"Pr(>F)"`. */
  colNames: string[];
  /** Row names (term labels and `"Residuals"`, or `"1"`, `"2"`, ... for a comparison). */
  rowNames: string[];
  /** One array per row; NaN where R prints nothing or NA. */
  table: number[][];
  /** R's warnings. */
  warnings: string[];
  /** The table with its sums of squares in the units of the fit (not overflowing): the effect sizes use it. R has no such element. */
  scaledTable?: ScaledTable;
}

/**
 * The exponent k that brings the responses of the fits (fitted values and residuals) into [1, 2). Rows of weight 0
 * are not in the fit and are left out (#350: a residual of 1e308 there made the sums of squares of the other rows
 * underflow)
 */
export function responseScale(fits: readonly LmFormulaResult[]): number {
  const used = (f: LmFormulaResult, v: readonly number[]): number[] =>
    f.weights === undefined ? Array.from(v) : v.filter((_, i) => f.weights![i] !== 0);
  return scaleToUnit(fits.flatMap((f) => [used(f, f.fittedValues), used(f, f.residuals)])).k;
}

/**
 * Residual sums of squares of fits in the scale of the response divided by 2^k (see src/internal/summary.ts): rss /
 * 2^2k when rss is in range, otherwise from the residuals scaled by 2^-k
 */
export function scaledRss(fits: readonly LmFormulaResult[], k: number): number[] {
  return fits.map((f) => {
    if (f.rss >= MIN_NORMAL && f.rss < Infinity) return ldexp(f.rss, -2 * k);
    let s = 0;
    f.residuals.forEach((r, i) => {
      // rows of weight 0 are not in the fit (their residual may even be infinite)
      const w = f.weights?.[i] ?? 1;
      if (w === 0) return;
      const v = ldexp(r, -k);
      s += w * v * v;
    });
    return s;
  });
}

const MIN_NORMAL = 2 ** -1022;

/** The weights and responses scaled by 2^-k of the rows of positive weight (rows of weight 0 are not in the fit) */
export function weightedResponse(fit: LmFormulaResult, k: number): (readonly [number, number])[] {
  return fit.y.flatMap((v, i) => ((fit.weights?.[i] ?? 1) === 0 ? [] : [[fit.weights?.[i] ?? 1, ldexp(v - (fit.offset?.[i] ?? 0), -k)] as const]));
}

/**
 * Where a sum over the weights overflows (the total of the weights of 1e308, #347), the weights are divided by an even
 * power of 2 2^kw, this one: the sums of squares are then in units of 2^(2k + kw)
 */
export function evenWeightExponent(wy: readonly (readonly [number, number])[]): number {
  const e = Math.floor(Math.log2(wy.reduce((a, [w]) => Math.max(a, w), 0)));
  return e - (((e % 2) + 2) % 2);
}

/**
 * Whether a residual sum of squares rss (of the response scaled by 2^-k, wy from {@link weightedResponse}) is 0
 * within rounding error: below 1e-30 times the weighted, uncentred sum of squares of the response, residuals below
 * 1e-15 of the response's size, about 4.5 times the rounding of a double (an exact fit of lm leaves at most 0.4 of
 * it). It was 1e-24 (residuals below 1e-12, 4500 roundings) before 1.44.1, which took the residuals of NIST's SmLs07-09
 * (data near 1e12 that differ in the first decimal) for rounding: sums of squares 0 and F NaN (experiments/debug144-log.md F1). The sum takes the weights divided by 2^kw first, and
 * by the even power of 2 of {@link evenWeightExponent} where it overflows. Also true for a NaN rss. Anova (car)
 * throws on it, the sequential table of anova and aovSummary takes the sums of squares as 0
 */
export function rssWithinRounding(wy: readonly (readonly [number, number])[], rss: number, kw = 0): boolean {
  const weightedSs = (kv: number): number => wy.reduce((a, [w, v]) => a + ldexp(w, -kv) * v * v, 0);
  let kss = kw;
  let ss = weightedSs(kss);
  if (!Number.isFinite(ss)) {
    kss = evenWeightExponent(wy);
    ss = weightedSs(kss);
  }
  return !(ldexp(rss, -kss) >= 1e-30 * ss);
}

/**
 * Sequential sums of squares of the terms (intercept row included when the model has one) and the residuals, of the
 * response scaled by 2^-k (k returned): F and p-values come from these, the sums of squares are scaled back by 2^2k
 */
export function sequentialTerms(fit: LmFormulaResult): { terms: { term: number; df: number; ss: number }[]; rdf: number; rss: number; k: number } {
  const k = responseScale([fit]);
  const { pivot } = fit.qr;
  const terms: { term: number; df: number; ss: number }[] = [];
  const byTerm = new Map<number, { term: number; df: number; ss: number }>();
  for (let i = 0; i < fit.rank; i++) {
    const t = fit.assign[pivot[i]!]!;
    let row = byTerm.get(t);
    if (row === undefined) {
      row = { term: t, df: 0, ss: 0 };
      byTerm.set(t, row);
      terms.push(row);
    }
    row.df++;
    row.ss += ldexp(fit.effects[i]!, -k) ** 2;
  }
  return { terms, rdf: fit.dfResidual, rss: scaledRss([fit], k)[0]!, k };
}

const upperF = (f: number, df1: number, df2: number): number => pf1(f, df1, df2, false, false);

/**
 * R 4.6's warning of summary.aov on a fit whose residual variance is negligible. R names the response by its column
 * name, or by its number where it has none; a fit from a formula has one response, which R's summary.aov names "1"
 */
export const AOV_PERFECT_FIT = "essentially perfect fit for ‘1’: summary may be unreliable";
/** anova.lm's warning on an essentially perfect fit */
const ANOVA_PERFECT_FIT = "ANOVA F-tests on an essentially perfect fit are unreliable";

/**
 * Whether summary.aov (R 4.6) warns of an essentially perfect fit: residual df positive and the residual variance
 * rss / rdf finite and below 1e-30 (mean(f)^2 + var(f)), f the fitted values (var(f) 0 for one value). An absolute
 * threshold, as R's (rss and f may be on any common scale)
 */
export function aovPerfectFit(f: readonly number[], rss: number, rdf: number): boolean {
  if (!(rdf > 0)) return false;
  const n = f.length;
  let mean = 0;
  for (const v of f) mean += v;
  mean /= n;
  let ss = 0;
  for (const v of f) ss += (v - mean) ** 2;
  const variance = n > 1 ? ss / (n - 1) : 0;
  const resvar = rss / rdf;
  return Number.isFinite(resvar) && resvar < (mean * mean + variance) * 1e-30;
}


/** The rows of the sequential table without the intercept, and the warning on a perfect fit */
function sequentialRows(fit: LmFormulaResult): { names: string[]; rows: { df: number; ss: number }[]; rdf: number; rss: number; k: number; perfect: boolean } {
  const s = sequentialTerms(fit);
  const kept = s.terms.filter((t) => t.term !== 0);
  let fss = 0;
  fit.fittedValues.forEach((f, i) => {
    const w = fit.weights?.[i] ?? 1;
    if (w !== 0) fss += w * ldexp(f, -s.k) ** 2;
  });
  return {
    names: kept.map((t) => fit.termLabels[t.term - 1]!),
    rows: kept,
    rdf: s.rdf,
    rss: s.rss,
    k: s.k,
    perfect: s.rss < 1e-10 * fss,
  };
}

function sequentialTable(fit: LmFormulaResult): AnovaTable {
  const s = sequentialRows(fit);
  const { names, rdf, k, perfect } = s;
  let { rows, rss } = s;
  // A residual sum of squares at the level of rounding (as Anova's, rssWithinRounding) is the residue of the QR of an
  // exact fit: it is taken as 0 (F = Inf), with the sums of squares of the terms at that level (0 / 0: F = NaN, data
  // all equal). R keeps the residue (F = 3.4e64 from 1 / 3e-65 for groups (1, 1) and (2, 2), F = 0.6 or 1 for equal
  // data). Other fits keep their bits
  if (rdf > 0) {
    const wy = weightedResponse(fit, k);
    if (rssWithinRounding(wy, rss)) {
      rss = 0;
      rows = rows.map((r) => (rssWithinRounding(wy, r.ss) ? { ...r, ss: 0 } : r));
    }
  }
  const rms = rss / rdf;
  const back = (v: number): number => ldexp(v, 2 * k);
  const table = rows.map(({ df, ss }) => {
    // no residual degrees of freedom: the residual mean square is 0 / 0 and F is NaN, as R's (the rounding residue of
    // the double-double sums of squares would give F = 0; 1.34.0, experiments/check134-X3-log.md)
    const f = rdf === 0 ? NaN : ss / df / rms;
    return [df, back(ss), back(ss / df), f, upperF(f, df, rdf)];
  });
  table.push([rdf, back(rss), rdf === 0 ? NaN : back(rms), NaN, NaN]);
  const colNames = ["Df", "Sum Sq", "Mean Sq", "F value", "Pr(>F)"];
  const rowNames = [...names, "Residuals"];
  const result: AnovaTable = { colNames, rowNames, table, warnings: perfect ? [ANOVA_PERFECT_FIT] : [] };
  // the sums of squares as fitted, for the effect sizes (scaledTables.ts; a copy of the table, `{ ...t }`, has them)
  const asFitted = rows.map(({ df, ss }) => [df, ss]);
  asFitted.push([rdf, rss]);
  result.scaledTable = { colNames: ["Df", "Sum Sq"], rowNames, table: asFitted };
  return result;
}

function comparisonTable(fits: readonly LmFormulaResult[]): AnovaTable {
  const rdf = fits.map((f) => f.dfResidual);
  // F from the residual sums of squares of the responses scaled by 2^-k; the sums of squares are scaled back
  const k = responseScale(fits);
  const rss = scaledRss(fits, k);
  const back = (v: number): number => ldexp(v, 2 * k);
  // the scale: the residual mean square of the (first) model with the smallest residual df
  let big = 0;
  rdf.forEach((d, i) => {
    if (d < rdf[big]!) big = i;
  });
  const scale = rss[big]! / rdf[big]!;
  // the warning of the sequential table on an essentially perfect fit of the model that gives the scale (R: none)
  let fss = 0;
  fits[big]!.fittedValues.forEach((f, i) => {
    const w = fits[big]!.weights?.[i] ?? 1;
    if (w !== 0) fss += w * ldexp(f, -k) ** 2;
  });
  // without residual degrees of freedom in the larger model there is no scale and no F test (F and p NaN, as R), and
  // no warning on its (necessarily perfect) fit; rss / 0 would make F 0 from a residue of rounding
  const noScale = rdf[big] === 0;
  const perfect = !noScale && rss[big]! < 1e-10 * fss;
  const table = fits.map((_, i) => {
    if (i === 0) return [rdf[0]!, back(rss[0]!), NaN, NaN, NaN, NaN];
    const df = rdf[i - 1]! - rdf[i]!;
    const ss = rss[i - 1]! - rss[i]!;
    // An F test needs the model with fewer parameters to be a special case of the other (R tests any pair: y ~ x2
    // against y ~ x1 + x3 gave F 1110); otherwise no test, as lmerAnova
    const [small, large] = df > 0 ? [fits[i - 1]!, fits[i]!] : [fits[i]!, fits[i - 1]!];
    // on the rows of positive weight only (the fits share their weights): rows of weight 0 are not in the residual sums
    // of squares, and one of them made nested columns look otherwise, as in glmAnova (#509)
    const active = (x: readonly (readonly number[])[]) => x.filter((_, r) => (small.weights?.[r] ?? 1) !== 0);
    // with other offset() terms the difference of the offsets must lie in the column space of the larger model too
    // (as for glm; R gives the F test whatever the offsets)
    const d = small.y.map((_, r) => (small.offset?.[r] ?? 0) - (large.offset?.[r] ?? 0));
    const smallX = d.some((v, r) => v !== 0 && (small.weights?.[r] ?? 1) !== 0) ? small.x.map((row, r) => [...row, d[r]!]) : small.x;
    let f = df === 0 || noScale || !nestedColumns(active(smallX), active(large.x)) ? NaN : ss / df / scale;
    if (f < 0) f = NaN;
    return [rdf[i]!, back(rss[i]!), df, back(ss), f, Number.isNaN(f) ? NaN : upperF(f, Math.abs(df), rdf[big]!)];
  });
  return {
    colNames: ["Res.Df", "RSS", "Df", "Sum of Sq", "F", "Pr(>F)"],
    rowNames: fits.map((_, i) => String(i + 1)),
    table,
    warnings: perfect ? [ANOVA_PERFECT_FIT] : [],
  };
}

/** Warning lists joined, each message once, in order of first appearance */
function mergeWarnings(...lists: readonly (readonly string[] | undefined)[]): string[] {
  const out: string[] = [];
  for (const l of lists) for (const w of l ?? []) if (!out.includes(w)) out.push(w);
  return out;
}

/**
 * Analysis of variance of linear models fitted from a formula. Equivalent to R's `anova()`. With one fit, the table of sequential (type I) sums
 * of squares, equivalent to R's `anova(fit)`: one row per term (the intercept left out), in the order of the model,
 * and `Residuals`. With several fits, the comparison of the models in the order given, equivalent to R's
 * `anova(fit1, fit2, ...)`: columns `Res.Df`, `RSS`, `Df`, `Sum of Sq`, `F`, `Pr(>F)`, the F tests scaled by the
 * residual mean square of the model with the fewest residual degrees of freedom.
 *
 * @param fit A fit from {@link lm} (or {@link aov} without `Error()`) with a formula.
 * @param fits More fits to compare with the first.
 *
 * @example
 * ```ts
 * const data = { y: [4.2, 5.1, 6.3, 5.8, 7.9, 8.4], g: ["a", "a", "b", "b", "c", "c"] };
 * const t = anova(lm("y ~ g", data));
 * t.rowNames; // ["g", "Residuals"]
 * ```
 *
 * @category Linear models and ANOVA
 */
export function anova(fit: LmFormulaResult, ...fits: LmFormulaResult[]): AnovaTable {
  const all = [fit, ...fits];
  for (const f of all) {
    if (typeof f !== "object" || f === null || !Array.isArray((f as Partial<LmFormulaResult>).effects)) {
      throw new TypeError("anova() needs fits from lm() or aov() with a formula");
    }
  }
  if (all.length === 1) {
    const t = sequentialTable(fit);
    // (a new object, with the table of the sums of squares as fitted, scaledTable)
    const out = { ...t, warnings: mergeWarnings(fit.warnings, t.warnings) };
    return reported("anova", out, fit);
  }
  if (all.some((f) => f.rows.length !== fit.rows.length)) throw new Error("models were not all fitted to the same size of dataset");
  // F tests compare residual sums of squares of the same observations: the same rows, response values and weights (R
  // compares only the number of rows; lmerAnova checks the same)
  const sameValues = (a: readonly number[] | undefined, b: readonly number[] | undefined): boolean =>
    a === b || (a !== undefined && b !== undefined && a.length === b.length && a.every((v, i) => Object.is(v, b[i])));
  if (all.some((f) => !sameValues(f.rows, fit.rows))) throw new Error("models were not all fitted to the same rows of the data");
  const same = all.filter((f) => f.response === fit.response);
  if (same.some((f) => !sameValues(f.y, fit.y))) throw new Error("models were not all fitted to the same response values");
  if (same.some((f) => !sameValues(f.weights, fit.weights))) throw new Error("models were not all fitted with the same weights");
  const warnings: string[] = [];
  if (same.length < all.length) {
    const removed = [...new Set(all.filter((f) => f.response !== fit.response).map((f) => f.response))];
    warnings.push(`models with response ${removed.map((r) => `‘${r}’`).join(", ")} removed because response differs from model 1`);
  }
  const tab = same.length === 1 ? sequentialTable(fit) : comparisonTable(same);
  tab.warnings = mergeWarnings(...all.map((f) => f.warnings), warnings, tab.warnings);
  return reported("anova", tab, ...all);
}

/**
 * Result of {@link aovSummary} for a fit with error strata.
 *
 * @category Linear models and ANOVA
 */
export interface AovStrataSummary extends DataUsageResult {
  /** The table of each stratum, in order, without the intercept stratum. */
  strata: AovStratum[];
  /** The fit's warnings (such as "Error() model is singular"), each once; R gives them when fitting. */
  warnings: string[];
  /** The tables of the strata with their sums of squares in the units of the fit: the effect sizes use them. R has no such element. */
  scaledTable?: ScaledTable[];
}

/**
 * The table of an analysis of variance fitted by {@link aov}. Equivalent to R's `summary()`. As R's
 * `summary(aov(formula, data))` for a fit without `Error()`: the rows of {@link anova}'s
 * sequential table, except that without residual degrees of freedom there is no `Residuals` row and no `F value` and
 * `Pr(>F)` columns. For a fit with an `Error()` term, the tables of the strata (`{ strata: [{ stratum: "Error: id",
 * colNames, rowNames, table }, ...] }`), without the intercept stratum. As R 4.6, `warnings` has "essentially perfect
 * fit for ‘1’: summary may be unreliable" where the residual variance of the fit (or of a stratum) is below 1e-30
 * times the mean square of its fitted values.
 *
 * @param fit A fit from {@link aov} (or {@link lm}) with a formula.
 *
 * @example
 * ```ts
 * const fit = aov("y ~ g", { y: [4.2, 5.1, 6.3, 5.8, 7.9, 8.4], g: ["a", "a", "b", "b", "c", "c"] });
 * const t = aovSummary(fit);
 * t.colNames; // ["Df", "Sum Sq", "Mean Sq", "F value", "Pr(>F)"]
 * t.table[0]; // [2, 12.413, 6.2067, 28.427, 0.011221]
 * ```
 *
 * @category Linear models and ANOVA
 */
export function aovSummary(fit: AovStrataFit): AovStrataSummary;
/**
 * The ANOVA table for a formula-based fit without error strata.
 *
 * @param fit Formula-based ANOVA or linear-model fit to summarize.
 */
export function aovSummary(fit: LmFormulaResult): AnovaTable;
/**
 * Summarize either a formula-based ANOVA fit or a fit with error strata.
 *
 * @param fit Formula-based ANOVA or error-strata fit to summarize.
 */
export function aovSummary(fit: LmFormulaResult | AovStrataFit): AnovaTable | AovStrataSummary;
export function aovSummary(fit: LmFormulaResult | AovStrataFit): AnovaTable | AovStrataSummary {
  if (typeof fit === "object" && fit !== null && (fit as AovStrataFit).multistratum === true) {
    const f = fit as AovStrataFit;
    // (with the fit's warnings, such as "Error() model is singular": they were left out)
    // (and summary.aov's warning on a stratum fitted essentially perfectly, R 4.6)
    const warnings = mergeWarnings(f.warnings, Array.isArray(f.summaryWarnings) ? f.summaryWarnings : undefined);
    const summary: AovStrataSummary = { strata: f.strata.filter((s) => s.stratum !== "Error: (Intercept)").map((s) => ({ ...s })), warnings };
    const scaled = scaledTableOf(f);
    if (Array.isArray(scaled)) summary.scaledTable = scaled.filter((_, i) => f.strata[i]!.stratum !== "Error: (Intercept)");
    return reported("aovSummary", summary, fit);
  }
  if (typeof fit !== "object" || fit === null || !Array.isArray((fit as Partial<LmFormulaResult>).effects)) {
    throw new TypeError("aovSummary() needs a fit from aov() with a formula");
  }
  const lmFit = fit as LmFormulaResult;
  const t = sequentialTable(lmFit);
  // summary.aov's own warning (R 4.6), on the fitted values and the residual sum of squares of the response scaled by
  // 2^-k (the residual sum of squares as computed, before rounding residue is taken as 0)
  const s = sequentialTerms(lmFit);
  const perfect = aovPerfectFit(lmFit.fittedValues.map((v) => ldexp(v, -s.k)), s.rss, s.rdf);
  // the fit's warnings, then summary.aov's; not anova.lm's "ANOVA F-tests on an essentially perfect fit are
  // unreliable", which R's summary.aov does not give (experiments/fuzz1351-tests-Banova.json, summary.aov cases 94, 97, 98)
  const warnings = mergeWarnings(lmFit.warnings, t.warnings.filter((w) => w !== ANOVA_PERFECT_FIT), perfect ? [AOV_PERFECT_FIT] : []);
  if (lmFit.dfResidual > 0) {
    // (with the table of the sums of squares as fitted, scaledTable)
    const out = { ...t, warnings };
    return reported("aovSummary", out, fit);
  }
  return reported("aovSummary", {
    colNames: t.colNames.slice(0, 3),
    rowNames: t.rowNames.slice(0, -1),
    table: t.table.slice(0, -1).map((r) => r.slice(0, 3)),
    warnings,
  }, fit);
}
