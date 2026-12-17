import type { LmFormulaResult } from "./lm.js";
import { type DataFrame } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import type { AovStrataFit } from "./aovStrata.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link proj}.
 *
 * @category Linear models and ANOVA
 */
export interface ProjOptions {
    /** One column per coefficient instead of per term. Default `false`. */
    onedf?: boolean;
    /** For a weighted fit: the columns on the scale of y (divided by sqrt(w)) instead of sqrt(w) y. Default `false`. */
    unweightedScale?: boolean;
}
/**
 * Result of {@link proj}.
 *
 * @category Linear models and ANOVA
 */
export interface ProjResult extends DataUsageResult {
    /** The column names: "(Intercept)", the terms (or coefficients), "Residuals". */
    colNames: string[];
    /** The projections: one row per observation used, one column per name. */
    values: number[][];
    /** The degrees of freedom of each column. */
    df: number[];
}
/**
 * Result of {@link proj} for a fit with Error() strata.
 * @category Linear models and ANOVA
 */
export interface ProjStrataResult extends DataUsageResult {
    /** One table per stratum, in order. */
    strata: (ProjResult & {
        /** The name of the stratum ("(Intercept)", an `Error()` term or "Within"). */
        stratum: string;
    })[];
}
/**
 * The projections of the response onto the terms of a linear model or aov fit (sequentially, as the ANOVA table):
 * the columns add up to the response and their sums of squares are the sequential sums of squares. Equivalent to R's
 * `proj()`. Observations of weight 0 get rows of zeros (R fails there).
 *
 * @example
 * ```ts
 * const d = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
 * proj(lm("y ~ g", d)).values[0]; // [5.2111, -0.077778, -0.033333]
 * ```
 *
 * @param fit Fitted linear-model or ANOVA-strata result.
 * @param options See {@link ProjOptions}; controls the projection calculation.
 * @category Linear models and ANOVA
 */
export declare function proj(fit: LmFormulaResult, options?: ProjOptions): ProjResult;
/**
 * The projections of the response onto the terms of each error stratum of an aov fit with an Error() term: one table
 * per stratum ("(Intercept)", the strata of the Error() terms, "Within"), the columns of all strata adding up to the
 * response, as R's proj of an aovlist.
 */
/**
 * Projections for an ANOVA fit with multiple error strata.
 *
 * @param fit ANOVA-strata fit returned by {@link aov} with an Error() term.
 * @param options See {@link ProjOptions}.
 */
export declare function proj(fit: AovStrataFit, options?: ProjOptions): ProjStrataResult;
/**
 * A table of {@link modelTables} or {@link replications}: the factors with their levels, and one value per cell (the
 * first factor varying fastest; NaN for an empty cell).
 *
 * @category Linear models and ANOVA
 */
export interface FactorTable {
    /** The factors of the term and their levels. */
    factors: {
        /** The name of the factor. */
        name: string;
        /** The levels of the factor, in order. */
        levels: string[];
    }[];
    /** One value per cell. */
    values: number[];
}
/**
 * Options for {@link modelTables}.
 *
 * @category Linear models and ANOVA
 */
export interface ModelTablesOptions {
    /** "effects" (default) or "means". */
    type?: "effects" | "means";
    /** Also the standard errors (balanced designs). Default `false`. */
    se?: boolean;
    /** The terms to tabulate. Default: all factor terms. */
    cterms?: readonly string[];
}
/**
 * Result of {@link modelTables}.
 *
 * @category Linear models and ANOVA
 */
export interface ModelTablesResult extends DataUsageResult {
    /** "effects" or "means". */
    type: "effects" | "means";
    /** The grand mean (type "means"). */
    grandMean?: number;
    /** The table of each term. */
    tables: Record<string, FactorTable>;
    /** The replications of each term: a number when balanced, else the counts per cell. */
    n: Record<string, number | number[]>;
    /** The standard errors of each term (effects, or differences of means), for balanced designs with `se`. */
    se?: Record<string, number>;
    /** R's warnings and messages. */
    warnings: string[];
}
/**
 * Tables of effects or means of the factor terms of an aov fit. Equivalent to R's `model.tables()`. `data` is the data
 * of the fit. Unbalanced designs get no standard errors (R's message "Design is unbalanced - use se.contrast() for
 * se's"); covariates are ignored with R's warning. For a fit with Error() strata each term's effects come from the
 * stratum where it lives, with that stratum's standard errors (a term in two strata: R's error "design is unbalanced so
 * cannot proceed"; means get no standard errors, with R's warning).
 *
 * @example
 * ```ts
 * const d = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
 * modelTables(aov("y ~ g", d) as LmFormulaResult, d, { type: "means" }).tables.g!.values; // [5.1333, 6.3667, 4.1333]
 * ```
 *
 * @throws RangeError for a weighted fit, unknown `cterms`, or data that do not give the fit's rows.
 * @param fit Linear-model or stratified-ANOVA fit returned by the corresponding fitting function.
 * @param data Data frame containing the observations used for the fit.
 * @param options See {@link ModelTablesOptions}; selects the terms and table statistics to report.
 * @category Linear models and ANOVA
 */
export declare function modelTables(fit: LmFormulaResult | AovStrataFit, data: DataFrame, options?: ModelTablesOptions): ModelTablesResult;
/**
 * Options for {@link seContrast}.
 *
 * @category Linear models and ANOVA
 */
export interface SeContrastOptions {
    /** With a list of groups: the coefficients of the groups (summing to 0). Default `[-1, 1, 0, ...]`. */
    coef?: readonly number[];
}
/**
 * The standard error of a contrast of the observations, sigma sqrt(w' H w) with H the hat matrix: given as groups of
 * rows (boolean arrays over the rows of `data`, each group's coefficient spread evenly over its rows), or as columns of
 * weights on the rows (one standard error per column). Equivalent to R's `se.contrast()`. For a fit with Error() strata,
 * sigma_s |w|^2 / |P_s w| with the part of w in the treatment space and the last stratum s where it has a projection
 * P_s w (as R).
 *
 * @example
 * ```ts
 * const d = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
 * seContrast(lm("y ~ g", d), [d.g.map((v) => v === "a"), d.g.map((v) => v === "b")]); // 0.27080
 * ```
 *
 * @throws RangeError for coefficients or columns that do not sum to 0, or groups of the wrong length.
 * @param fit Linear-model or stratified-ANOVA fit whose coefficients are contrasted.
 * @param contrast One or more coefficient-contrast vectors or indicator rows.
 * @param options See {@link SeContrastOptions}; controls the contrast covariance and standard-error calculation.
 * @category Linear models and ANOVA
 */
export declare function seContrast(fit: LmFormulaResult | AovStrataFit, contrast: readonly (readonly boolean[])[] | readonly (readonly number[])[], options?: SeContrastOptions): number | number[];
/**
 * Result of {@link replications}.
 *
 * @category Linear models and ANOVA
 */
export interface ReplicationsResult extends DataUsageResult {
    /** Whether every cell of every term has the same count. */
    balanced: boolean;
    /** The replication of each term when balanced. */
    replications?: Record<string, number>;
    /** The counts per cell of each term. */
    tables: Record<string, FactorTable>;
    /** R's warnings. */
    warnings: string[];
}
/**
 * The number of replications of each factor term of a formula in the data (rows with a missing value dropped).
 * Equivalent to R's `replications()`.
 *
 * @example
 * ```ts
 * replications("y ~ a * b", { y: [1, 2, 3, 4], a: ["p", "p", "q", "q"], b: ["u", "v", "u", "v"] }).replications; // { a: 2, b: 2, "a:b": 1 }
 * ```
 *
 * @param formula Formula describing the factors whose cell replication counts are requested.
 * @param data Data frame containing the factor columns.
 * @category Linear models and ANOVA
 */
export declare function replications(formula: string, data: DataFrame): ReplicationsResult;
/**
 * A matrix with row and column names.
 *
 * @category Linear models and ANOVA
 */
export interface NamedMatrix {
    /** The row names. */
    rowNames: string[];
    /** The column names. */
    colNames: string[];
    /** The values, one array per row. */
    values: number[][];
}
/**
 * Result of {@link alias}.
 *
 * @category Linear models and ANOVA
 */
export interface AliasResult extends DataUsageResult {
    /** The formula. */
    model: string;
    /** Each aliased coefficient (rows) as a combination of the estimable ones (columns); absent without aliasing. */
    complete?: NamedMatrix;
    /** The correlations of the estimates above the diagonal (with `partial`); absent when all are 0. */
    partial?: NamedMatrix;
}
/**
 * The aliasing of a linear model: the coefficients that are exact linear combinations of others (Complete) and,
 * optionally, the correlations of the estimates (Partial). Equivalent to R's `alias()`. R prints Complete as
 * fractions; these are the numbers.
 *
 * @example
 * ```ts
 * const d = { y: [1, 3, 2, 5, 4], x1: [1, 2, 3, 4, 5], x2: [2, 4, 6, 8, 10] };
 * alias(lm("y ~ x1 + x2", d)).complete!.values; // [[0, 2]]
 * ```
 *
 * @param fit Fitted linear model whose coefficient aliasing is examined.
 * @param options Set `complete` and `partial` to request exact dependencies and estimate correlations.
 * @category Linear models and ANOVA
 */
export declare function alias(fit: LmFormulaResult, options?: {
    complete?: boolean; /** Whether to compute `partial`. Default `false`. */
    partial?: boolean;
}): AliasResult;
/**
 * Options for {@link dummyCoef}.
 *
 * @category Linear models and ANOVA
 */
export interface DummyCoefOptions {
    /** Aliased coefficients as NaN instead of 0. Default `false`. */
    useNa?: boolean;
    /** The contrasts the fit used (as for {@link lm}). Default: those the fit records. */
    contrasts?: Record<string, ContrastName>;
}
/**
 * The coefficients of a linear model expanded to all levels of each term (aliased ones 0): for a factor term the value
 * of each cell (the first factor varying fastest, names joined by ":"), for a covariate its coefficient (per level of
 * the factors it interacts with), for a term of several numeric columns (poly, ns) all its coefficients. Equivalent to
 * R's `dummy.coef()`. `data` is the data of the fit.
 *
 * @example
 * ```ts
 * const d = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
 * dummyCoef(lm("y ~ g", d), d).g; // { names: ["a", "b", "c"], values: [0, 1.2333, -1] }
 * ```
 *
 * @param fit Linear-model fit returned by {@link lm} using a formula.
 * @param data Data frame used to construct the model matrix.
 * @param options See {@link DummyCoefOptions}; controls the factor and coefficient coding.
 * @category Linear models and ANOVA
 */
export declare function dummyCoef(fit: LmFormulaResult, data: DataFrame, options?: DummyCoefOptions): Record<string, {
    /** The level names of the term. */
    names: string[];
    /** The coefficient of each level, in the order of `names`. */
    values: number[];
}>;
