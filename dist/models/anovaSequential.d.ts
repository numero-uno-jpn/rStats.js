import type { AovStrataFit, AovStratum } from "./aovStrata.js";
import type { LmFormulaResult } from "./lm.js";
import { type ScaledTable } from "./scaledTables.js";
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
export declare function responseScale(fits: readonly LmFormulaResult[]): number;
/**
 * Residual sums of squares of fits in the scale of the response divided by 2^k (see src/internal/summary.ts): rss /
 * 2^2k when rss is in range, otherwise from the residuals scaled by 2^-k
 */
export declare function scaledRss(fits: readonly LmFormulaResult[], k: number): number[];
/** The weights and responses scaled by 2^-k of the rows of positive weight (rows of weight 0 are not in the fit) */
export declare function weightedResponse(fit: LmFormulaResult, k: number): (readonly [number, number])[];
/**
 * Where a sum over the weights overflows (the total of the weights of 1e308, #347), the weights are divided by an even
 * power of 2 2^kw, this one: the sums of squares are then in units of 2^(2k + kw)
 */
export declare function evenWeightExponent(wy: readonly (readonly [number, number])[]): number;
/**
 * Whether a residual sum of squares rss (of the response scaled by 2^-k, wy from {@link weightedResponse}) is 0
 * within rounding error: below 1e-30 times the weighted, uncentred sum of squares of the response, residuals below
 * 1e-15 of the response's size, about 4.5 times the rounding of a double (an exact fit of lm leaves at most 0.4 of
 * it). It was 1e-24 (residuals below 1e-12, 4500 roundings) before 1.44.1, which took the residuals of NIST's SmLs07-09
 * (data near 1e12 that differ in the first decimal) for rounding: sums of squares 0 and F NaN (experiments/debug144-log.md F1). The sum takes the weights divided by 2^kw first, and
 * by the even power of 2 of {@link evenWeightExponent} where it overflows. Also true for a NaN rss. Anova (car)
 * throws on it, the sequential table of anova and aovSummary takes the sums of squares as 0
 */
export declare function rssWithinRounding(wy: readonly (readonly [number, number])[], rss: number, kw?: number): boolean;
/**
 * Sequential sums of squares of the terms (intercept row included when the model has one) and the residuals, of the
 * response scaled by 2^-k (k returned): F and p-values come from these, the sums of squares are scaled back by 2^2k
 */
export declare function sequentialTerms(fit: LmFormulaResult): {
    terms: {
        term: number;
        df: number;
        ss: number;
    }[];
    rdf: number;
    rss: number;
    k: number;
};
/**
 * R 4.6's warning of summary.aov on a fit whose residual variance is negligible. R names the response by its column
 * name, or by its number where it has none; a fit from a formula has one response, which R's summary.aov names "1"
 */
export declare const AOV_PERFECT_FIT = "essentially perfect fit for \u20181\u2019: summary may be unreliable";
/**
 * Whether summary.aov (R 4.6) warns of an essentially perfect fit: residual df positive and the residual variance
 * rss / rdf finite and below 1e-30 (mean(f)^2 + var(f)), f the fitted values (var(f) 0 for one value). An absolute
 * threshold, as R's (rss and f may be on any common scale)
 */
export declare function aovPerfectFit(f: readonly number[], rss: number, rdf: number): boolean;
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
export declare function anova(fit: LmFormulaResult, ...fits: LmFormulaResult[]): AnovaTable;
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
export declare function aovSummary(fit: AovStrataFit): AovStrataSummary;
/**
 * The ANOVA table for a formula-based fit without error strata.
 *
 * @param fit Formula-based ANOVA or linear-model fit to summarize.
 */
export declare function aovSummary(fit: LmFormulaResult): AnovaTable;
/**
 * Summarize either a formula-based ANOVA fit or a fit with error strata.
 *
 * @param fit Formula-based ANOVA or error-strata fit to summarize.
 */
export declare function aovSummary(fit: LmFormulaResult | AovStrataFit): AnovaTable | AovStrataSummary;
