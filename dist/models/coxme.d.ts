import { type CoxphFormulaResult, type CoxphVarUnits } from "./coxph.js";
import type { FormulaModelInfo } from "./formulaPredict.js";
import type { DataFrame } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import { type SurvFormulaInfo } from "./survivalFormula.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options of {@link coxme}.
 *
 * @category Mixed models
 */
export interface CoxmeOptions extends NaActionOptions {
    /** Handling of tied event times. Default `"efron"`. */
    ties?: "efron" | "breslow";
    /** Case weights: an array parallel to the rows of `data`, or the name of a column. */
    weights?: readonly (number | null)[] | Float64Array | string;
    /** A contrast per factor of the fixed part (default `"contr.treatment"`). */
    contrasts?: Record<string, ContrastName>;
    /**
     * The values of columns in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing): the event column of `Surv()` takes `[<censored value>, <event
     * value>]` (exactly two, R's `Surv(time, status == <event value>)`; a value not listed is missing, its row dropped,
     * as in R), a factor of the fixed part the order of its levels (the first the reference).
     */
    levels?: LevelsOption;
    /**
     * Fixed variances, one entry per random term in the order of `varCorr` (`null` to estimate a term): a number for a
     * term with one variance, or for a correlated term the lower triangle by column of the matrix with the variances on
     * the diagonal and the correlations below it, as R's `vfixed = list(...)`: `[v1, r21, v2]` for two variables,
     * `[v1, r21, r31, v2, r32, v3]` for three.
     */
    vfixed?: readonly (number | readonly number[] | null)[];
    /** Starting variances, in the same form as `vfixed` (default: the best of a grid of R's `varinit`). */
    vinit?: readonly (number | readonly number[] | null)[];
    /**
     * coxme's sparse approximation `[minLevels, maxShare]` (default `[50, 0.02]`, R's), or `false` for the exact
     * Laplace approximation. The second derivatives between two different sparse levels are taken as 0, as in R. For a
     * term with random slopes the intercepts of the levels are taken at the mean of each covariate, so that the fit does
     * not depend on the covariate's origin (R's approximation, with the intercepts at 0, does).
     */
    sparse?: readonly [number, number] | false;
    /** Control of the inner Newton-Raphson iterations. */
    control?: {
        /**
         * The most Newton-Raphson iterations of the final fit at the estimated variances, started from 0 (R's
         * `coxme.control(iter.max)`; truncated to an integer, as R's; a negative value is an error). The search over the
         * variances is not limited by it (as R's, whose search has its own count of inner iterations): at each variance
         * the inner iterations run to convergence. Without it the final fit also runs to convergence, from the search's
         * last solution. R warns ("Ran out of iterations and did not converge") when the final fit stops at the limit
         * (not for 0); R's inner iterations stop at a relative change of the penalized likelihood of 1e-8, rStats.js's at
         * a step of 1e-11, so a small limit can stop rStats.js where R has converged.
         */
        iterMax?: number;
    };
}
/**
 * A random effect's variances and correlations (R's `VarCorr(fit)[[term]]`).
 *
 * @category Mixed models
 */
export interface CoxmeVarCorr {
    /** The term's name (the grouping, such as `"inst"`, `"center/trt"`, `"1"` for a shrinkage term; repeated names get `.1`, `.2`). */
    group: string;
    /** The variables (`"Intercept"`, `"(Intercept)"` for nested terms, slopes by name, `"(Shrinkage)"`). */
    variables: string[];
    /** The variances. */
    variance: number[];
    /** The standard deviations. */
    stdDev: number[];
    /** The correlation matrix (identity for one variable). */
    correlation: number[][];
}
/**
 * A random term's coefficients (R's `ranef(fit)[[term]]`).
 *
 * @category Mixed models
 */
export interface CoxmeRanef {
    /** The term's name, as in {@link CoxmeVarCorr}. */
    group: string;
    /** The levels in R's order (for a sparse grouping the sparse levels first), or the shrunken columns. */
    levels: string[];
    /** The variables (columns of `values`). */
    variables: string[];
    /** The coefficients: one row per level, one column per variable. */
    values: number[][];
}
/**
 * A likelihood-ratio test of the printout of a coxme fit.
 *
 * @category Mixed models
 */
export interface CoxmeTest {
    /** 2 (loglik − null loglik). */
    chisq: number;
    /** Degrees of freedom. */
    df: number;
    /** Upper chi-squared tail. */
    pValue: number;
    /** chisq − 2 df. */
    aic: number;
    /** chisq − log(events) df. */
    bic: number;
}
/**
 * Result of {@link coxme}.
 *
 * @category Mixed models
 */
export interface CoxmeResult extends NaActionResult {
    /** The formula. */
    formula: string;
    /** The fixed coefficients (R's `fixef`). */
    coefficients: number[];
    /** Their names. */
    coefNames: string[];
    /** The variance matrix of the fixed coefficients (R's `vcov`). */
    vcov: number[][];
    /** Standard errors of the fixed coefficients. */
    se: number[];
    /** Wald z statistics. */
    z: number[];
    /** Two-sided p-values. */
    pValue: number[];
    /** The random coefficients, one entry per term (R's `ranef`). */
    ranef: CoxmeRanef[];
    /** The variances of the random effects, one entry per term (R's `VarCorr`). */
    varCorr: CoxmeVarCorr[];
    /** The log partial likelihoods: null (β = 0, b = 0), integrated (IPL), penalized (PPL) (R's `loglik`). */
    loglik: [number, number, number];
    /** The log partial likelihood at the solution, unpenalized (the printout's "Fitted"). */
    loglikFitted: number;
    /** Degrees of freedom of the integrated and of the penalized likelihood (R's `df`). */
    df: [number, number];
    /** The tests of the printout: the integrated and the penalized likelihood ratio. */
    integrated: CoxmeTest;
    /** See `integrated`. */
    penalized: CoxmeTest;
    /** Number of events. */
    nevent: number;
    /** Number of observations used. */
    n: number;
    /** The linear predictors Xβ + Zb (not centred, as R's), one per row used, in input order. */
    linearPredictors: number[];
    /** The means of the fixed covariates. */
    means: number[];
    /** 0-based rows of the data used. */
    rows: number[];
    /** The full variance matrix of (b, β), random coefficients first in the order of `ranef` (R's `variance`). */
    variance: number[][];
    /** Whether the outer maximisation converged. */
    converged: boolean;
    /** Warnings. */
    warnings: string[];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /** The formula's coefficient names, terms and strata. R has no such element. */
    survInfo?: SurvFormulaInfo;
    /**
     * The variance of the fixed coefficients in units of powers of 2, vcov_ab = unit_ab 2^(exp_a + exp_b): `emmeans`
     * uses it. R has no such element.
     */
    varUnits?: CoxphVarUnits;
    /** The pieces of the formula and the data that `coxmeAnova` refits from. R has no such element. */
    formulaParts?: CoxmeFormulaParts;
}
/**
 * The pieces of a coxme fit's formula, its data and options, from which {@link coxmeAnova} refits the sequence of
 * models (the result's field `formulaParts`).
 *
 * @category Survival analysis
 */
export interface CoxmeFormulaParts {
    /** The left-hand side (`Surv(time, status)`). */
    lhs: string;
    /** The fixed terms, without strata(). */
    fixedTerms: string[];
    /** The strata() terms. */
    strataTerms: string[];
    /** The random-effects terms, each in parentheses. */
    bars: string[];
    /** The data frame given to coxme (the same object). */
    data: DataFrame;
    /** The options given to coxme. */
    options: CoxmeOptions;
}
/**
 * Fit a Cox model with Gaussian random effects. Equivalent to R's `coxme::coxme()`.
 *
 * Where the partial likelihood is monotone in a fixed effect (a binary covariate whose subjects with 1 all fail
 * first), the fit is returned with R's warning "Loglik converged before variable j ; coefficient may be infinite.":
 * that coefficient, its variance and what depends on it are where the iterations stopped, not estimates (R stops at
 * other values).
 *
 * Times are compared exactly, as R's coxme: unlike {@link coxph}, times within rounding error of each other are not
 * merged into ties.
 *
 * @param formula A formula such as `"Surv(time, status) ~ x + (1 | g)"`: the fixed part as for {@link coxph}
 * (strata() included), random terms `(1 | g)` (an intercept per level), `(1 + x | g)` (a correlated intercept and
 * slope), `(x | g)` (a slope only: no intercept is implied, as coxme), `(1 | a/b)` (nested: the terms `a/b` and
 * `a`), several terms (crossed) and `(x + z | 1)` (shrinkage of covariates, one variance).
 * @param data The data frame: an object of columns.
 * @param options See {@link CoxmeOptions}.
 *
 * @example
 * ```ts
 * const d = {
 *   time: [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11],
 *   status: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
 *   x: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const fit = coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.5] });
 * fit.coefNames; // ["x"]
 * ```
 *
 * @category Mixed models
 */
export declare function coxme(formula: string, data: DataFrame, options?: CoxmeOptions): CoxmeResult;
/** @internal The fit, with the pieces predict and the tests need */
export declare function fitCoxme(formula: string, data: DataFrame, options?: CoxmeOptions): CoxmeResult;
/**
 * Predictions of a coxme fit: the linear predictors Xβ + Zb of the rows used (`"lp"`, not centred, as R's) or their
 * exponentials (`"risk"`). R does not support new data, nor does this. Equivalent to R's `coxme::predict.coxme()`.
 *
 * @param fit A {@link coxme} fit.
 * @param type `"lp"` (default) or `"risk"`.
 *
 * @example
 * ```ts
 * const d = {
 *   time: [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11],
 *   status: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
 *   x: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const fit = coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.5] });
 * coxmePredict(fit, "risk").length; // 12
 * ```
 *
 * @category Mixed models
 */
export declare function coxmePredict(fit: CoxmeResult, type?: "lp" | "risk"): number[];
/** coxmePredict without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function coxmePredictRows(fit: CoxmeResult, type?: "lp" | "risk"): number[];
/**
 * A row of {@link coxmeAnova}'s table.
 *
 * @category Mixed models
 */
export interface CoxmeAnovaRow {
    /** The row's name (`"NULL"` and the terms for one fit, `"1"`, `"2"`, ... for several). */
    name: string;
    /** The log partial likelihood: the integrated one of a coxme fit, the final one of a coxph fit. */
    loglik: number;
    /** 2 × the change of loglik from the row before to the larger of the two models (NaN in the first row). */
    chisq: number;
    /** The change of the degrees of freedom, not negative (NaN in the first row). */
    df: number;
    /** Upper chi-squared tail (NaN in the first row). */
    pValue: number;
}
/**
 * Result of {@link coxmeAnova}.
 *
 * @category Mixed models
 */
export interface CoxmeAnovaResult extends DataUsageResult {
    /** The table's rows. */
    rows: CoxmeAnovaRow[];
    /** For several fits, their formulas. */
    formulas?: string[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fits (with one fit, also
     * those of the refits of its smaller models). anova.coxme gives none of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * Analysis of deviance of coxme fits. Equivalent to R's `coxme::anova.coxme()`. One fit: a sequential table, the null log partial likelihood
 * (no covariates, no random effects) and then the integrated likelihood as each fixed term is added in turn (each
 * model refitted with the random terms; R refits through the fit's call, which fails for more than one term, log
 * 3.7), Df the number of the term's coefficients. Several fits (coxme or {@link coxph} formula fits, in either
 * order of size): their log likelihoods (integrated for coxme) and the likelihood-ratio tests of each against the one
 * before, Df the change of the degrees of freedom (the integrated df of a coxme fit, the number of coefficients of a
 * coxph fit).
 *
 * @param fits One coxme fit, or several fits.
 *
 * @example
 * ```ts
 * const d = {
 *   time: [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11],
 *   status: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
 *   x: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const fit = coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.5] });
 * coxmeAnova(fit).rows.map((r) => r.name); // ["NULL", "x"]
 * ```
 *
 * @category Mixed models
 */
export declare function coxmeAnova(...fits: (CoxmeResult | CoxphFormulaResult)[]): CoxmeAnovaResult;
