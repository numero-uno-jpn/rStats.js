import type { DataFrame } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import { type MixedModelStructure } from "./mixedStructure.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import { type MixedSubset } from "./mixedSubset.js";
import { type MixedControl } from "./mixedControl.js";
/**
 * A contrast of a factor of lmer's fixed effects: R's `contr.treatment`, `contr.sum`, `contr.helmert` or `contr.poly`
 * (orthogonal polynomials in the level scores 1, 2, ..., columns `.L`, `.Q`, `.C`, `^4`, ...).
 *
 * @category Mixed models
 */
export type LmerContrastName = ContrastName | "contr.poly";
/**
 * Options of {@link lmer}. Only the keys below are accepted: R's `na.action` (see `naAction`), `verbose` and
 * `devFunOnly` give the Error `lmer: argument '<key>' is not supported`, any other key a RangeError (a key whose value
 * is `undefined` included).
 *
 * @category Mixed models
 */
export interface LmerOptions extends NaActionOptions {
    /**
     * Whether to minimise the REML criterion (default `true`) or the ML deviance (`false`). As in R's conditions, a
     * number is `false` for 0 and `true` otherwise; `null` and other values (the strings `"TRUE"`, `"FALSE"` included)
     * are TypeErrors. The result's `REML` is the boolean.
     */
    REML?: boolean;
    /**
     * A contrast per factor of the fixed-effects part: `"contr.treatment"` (default), `"contr.sum"`, `"contr.helmert"` or
     * `"contr.poly"` (see {@link LmerContrastName}); the random-effects terms always use treatment contrasts. A name that
     * is not a variable of the fixed-effects part (a grouping variable alone included) gives the warning
     * `variable 'B' is absent, its contrast will be ignored`.
     */
    contrasts?: Record<string, LmerContrastName>;
    /** The order of the levels of a factor (`{ A: ["c", "a", "b"] }`), as `factor(x, levels = ...)` in R. */
    levels?: LevelsOption;
    /**
     * Prior weights, as lme4's `weights`: the residual variance of row i is σ² / w_i. One number per row of `data`
     * (`null` or NaN is missing: the row is dropped), or the name of a numeric column. Weights must be finite and at
     * least 0; a row of weight 0 carries no information and is left out of the likelihood (its fitted value and
     * residual are still given; lme4 counts it, so that its log-likelihood is -Infinity: D1567).
     */
    weights?: readonly (number | null)[] | Float64Array | string;
    /**
     * An offset added to the linear predictor, as lme4's `offset`: one number per row of `data` (`null` or NaN is
     * missing), or the name of a numeric column. `offset()` terms of the formula add to it.
     */
    offset?: readonly (number | null)[] | Float64Array | string;
    /**
     * The rows of `data` to use, as lme4's `subset`: one boolean per row, or 0-based row indices (see {@link MixedSubset}).
     * The fit is that of the data restricted to those rows, with the bases of `poly()`, `ns()`,
     * `bs()` and `scale()` from all the rows, as in R; its `rows`, `naAction` and per-row outputs are relative to
     * the restricted data.
     */
    subset?: MixedSubset;
    /**
     * lme4's lmerControl() as an object, with R's names (see {@link MixedControl}): its checking options and the
     * singular-fit check change what the fit stops on, warns or tells about; the options of lme4's optimiser are
     * accepted and change nothing (the estimate is the exact optimum).
     */
    control?: MixedControl;
    /**
     * The starting θ, as lme4's `start` (`{ theta: [...] }` or the vector itself): one value per element of θ (the
     * result's `theta` has the layout). The minimisation starts there; the estimate is the same unless the criterion has
     * several local minima.
     */
    start?: readonly number[] | {
        theta?: readonly number[];
    };
}
/**
 * The variance and correlation parameters of a random-effects term in a {@link LmerResult}: one entry of R's
 * `VarCorr()`.
 *
 * @category Mixed models
 */
export interface LmerVarCorr {
    /** The grouping factor's name, such as `"Subject"` or `"cask:batch"`. */
    group: string;
    /** The names of the term's columns, such as `["(Intercept)", "Days"]`. */
    columns: string[];
    /** The standard deviations of the random effects, one per column. */
    sd: number[];
    /** Their correlation matrix (array of rows; 1 on the diagonal). */
    corr: number[][];
}
/**
 * The conditional modes of the random effects of a grouping factor in a {@link LmerResult}: one entry of R's
 * `ranef()`.
 *
 * @category Mixed models
 */
export interface LmerRanef {
    /** The grouping factor's name. */
    group: string;
    /** Its levels (the rows of `values`). */
    levels: string[];
    /** The columns of all the terms of this grouping factor, in term order. */
    columns: string[];
    /** One array per level, one value per column. */
    values: number[][];
}
/**
 * Result of {@link lmer}: the fit of a linear mixed model and the quantities of R's methods for it.
 *
 * @category Mixed models
 */
export interface LmerResult extends NaActionResult {
    /** The formula. */
    formula: string;
    /** Whether the REML criterion was minimised (otherwise the ML deviance). */
    REML: boolean;
    /** Number of rows used (rows of prior weight 0 not counted). */
    nObs: number;
    /**
     * 0-based indices of the rows of `data` used (rows with a missing value in a variable of the formula dropped; rows of
     * weight 0 kept). With `subset`, of the rows of the restricted data.
     */
    rows: number[];
    /** The estimate of the covariance parameters θ (R's `getME(fit, "theta")`): the lower triangles of the relative covariance factors, by term, column-major. */
    theta: number[];
    /** Names of the columns of the fixed-effects model matrix (aliased columns dropped). */
    fixefNames: string[];
    /** The fixed effects β̂ (R's `fixef()`). */
    fixef: number[];
    /** The coefficient table of the fixed effects (R's `coef(summary(fit))`). */
    coefTable: {
        /** Estimates (R's `Estimate`). */
        estimate: number[];
        /** Standard errors (R's `Std. Error`). */
        stdError: number[];
        /** t statistics (R's `t value`). */
        tValue: number[];
    };
    /** The covariance matrix of the fixed effects (R's `vcov()`), array of rows. */
    vcov: number[][];
    /** The residual standard deviation (R's `sigma()`). */
    sigma: number;
    /** The variance components, one entry per random-effects term (R's `VarCorr()`). */
    varCorr: LmerVarCorr[];
    /** The conditional modes of the random effects, one entry per grouping factor (R's `ranef()`). */
    ranef: LmerRanef[];
    /** Fitted values Xβ̂ + Zb̂ (plus the offset), one per row used (R's `fitted()`). */
    fitted: number[];
    /** Residuals y − fitted (R's `residuals()`, the response residuals also for a weighted fit). */
    residuals: number[];
    /** The log-likelihood, or the REML log-likelihood for a REML fit (R's `logLik()`). */
    logLik: number;
    /** Degrees of freedom of the log-likelihood: the numbers of fixed effects and of θ, plus 1 (for σ). */
    df: number;
    /** Akaike's information criterion (R's `AIC()`). */
    AIC: number;
    /** Schwarz's Bayesian information criterion (R's `BIC()`). */
    BIC: number;
    /** The ML deviance at the estimates, for either kind of fit (R's `deviance(fit, REML = FALSE)`). */
    deviance: number;
    /** The REML criterion at the estimates, for either kind of fit (R's `REMLcrit()`). */
    REMLcrit: number;
    /**
     * Whether the fit is singular: a diagonal element of a relative covariance factor below 1e-4 (R's `isSingular()`; on the
     * random-effects columns divided by powers of 2 near their size, so that it does not depend on their units). */
    singular: boolean;
    /** R's messages (a rank-deficient fixed-effects matrix, a singular fit). */
    messages: string[];
    /** R's warnings (predictors on very different scales). */
    warnings: string[];
}
/**
 * The columns of the blocks T_k as lists of θ indices, the diagonal element first: changing the sign of a column
 * leaves the criterion unchanged (Λ_θ → Λ_θ D with D = diag(±1) per level, matched by u → D u)
 */
export declare function columnsOfTheta(s: MixedModelStructure): number[][];
/**
 * The criterion (REML criterion or ML deviance) and its gradient with respect to θ at `theta`. Internal: the fit uses
 * the sparse {@link profiledDeviance}; the regression test injects the dense reference implementation.
 */
export type MixedCriterion = (s: MixedModelStructure, theta: readonly number[], reml: boolean) => {
    f: number;
    g: number[];
};
/**
 * The exponent e_k of 2 of each element of θ (internal; issue #11): that of the largest |value| of the column of Z of
 * its row in the term (over the levels). With the columns of Z divided by c_i = 2^e_i, Λ' = C Λ: θ'_k = c_i θ_k, the
 * blocks stay lower triangular with the same signs, and the model (and its criterion) is the same
 */
export declare function thetaColumnExponents(s: MixedModelStructure): {
    theta: number[];
    z: number[];
};
/**
 * The start with the terms exchanged: those removed at `theta` (block all 0) at their initial values, the others at 0.
 * Undefined unless some terms are removed and some are not. The restarts only remove a term from a minimum, so they
 * never leave one where another term is 0.
 */
export declare function exchangedTerms(s: MixedModelStructure, theta: readonly number[]): number[] | undefined;
/**
 * The first option check of lmer and of lmerTest's functions (internal; oracle/report-0.14.0-behaviour.md, section
 * 3): `options` must be an object when given (not null, not an array), and none of its own keys, in order, among those
 * of R that are not supported (the first gives an Error naming it). A key whose value is `undefined` counts as given.
 * The unknown keys are checked after it (a RangeError of checkOptions, generated by scripts/option-keys.mjs, which
 * keeps a first statement calling this function before its checks).
 */
export declare function checkLmerOptions(fn: string, options: unknown, unsupported: readonly string[]): void;
/**
 * A logical option as R's conditions take it (internal): `undefined` gives the default, a boolean itself, a number
 * other than NaN `false` for 0 and `true` otherwise; `null` and anything else are TypeErrors.
 */
export declare function logicalOption(value: unknown, defaultValue: boolean): boolean;
/**
 * Fit a linear mixed model by REML (default) or maximum likelihood. Equivalent to `lme4::lmer()` in R. With the
 * quantities of its methods: `fixef()`, `coef(summary())` (without p-values), `vcov()`, `sigma()`, `VarCorr()`,
 * `ranef()`, `fitted()`, `residuals()`, `logLik()`, `AIC()`, `BIC()`, `deviance()`, `REMLcrit()` and `isSingular()`.
 *
 * The formula has random-effects terms `(lhs | group)` (correlated effects of the columns of `lhs` within each level
 * of `group`) or `(lhs || group)` (uncorrelated); `group` may be `a:b` (the combinations), `a/b` (nested: `b:a` and
 * `a`) and so on, as in lme4. The fixed-effects part is coded as in {@link lm}; aliased columns are dropped (with a
 * message). Rows with a missing value in a variable of the formula (or in `weights` or `offset`) are dropped (`rows`
 * lists those used; see `naAction`), and `subset` restricts the data (after `poly()`, `ns()`, `bs()` and
 * `scale()`, whose bases are those of all the rows, as in R). Prior `weights` make the residual variance
 * of row i σ² / w_i, an `offset` (or `offset()` terms of the formula) is added to the linear predictor, as in lme4; a
 * row of weight 0 is left out of the likelihood (D1567). `control` takes lme4's lmerControl() as an object (its
 * checks change what stops the fit or is warned about; the options of lme4's optimiser change nothing), and `start`
 * the starting θ.
 *
 * The covariance parameters θ are the lower triangles of the relative covariance factors of the terms. The criterion
 * can have several local minima: other than with a `start` of the user a lower one is looked for, and the lowest found is
 * kept, so that the estimate does not depend on the origin and units of the columns as lme4's single start does. With
 * one scalar random effect, `(1 | g)` or `(0 + x | g)`, it is the global minimum; with several variance parameters
 * the search is wide but no proof. The estimate is the minimiser of the profiled criterion (lme4's optimiser stops close to it, so lme4's values typically
 * differ in the 5th to 9th significant digit). Elements on the boundary are exactly 0, and the fit is then singular.
 * Elements on which the criterion does not depend at the estimate (a random slope of a level that occurs in one group
 * only, once the intercept's element is 0) stay at the start, 1 on the diagonal and 0 off it, as in lme4.
 * Where the fixed and random effects fit the response exactly, the criterion decreases without bound as θ grows and the
 * residual variance tends to 0, or tends to a limit. There is then no estimate, an Error, unless a local minimum lies
 * below the criterion at random effects 10^4 times the residual standard deviation: that is returned, with a message
 * in `messages` (lme4 stops at one or the other with a convergence warning that depends on the case). A criterion that does not depend on θ (REML with one
 * residual degree of freedom, or random-effects columns within those of the fixed part) is fitted, θ at its start. A column of a random-effects term beyond 2^±500 in size whose estimate cannot be evaluated in
 * the units of the data (θ overflows there) is a RangeError: rescale that predictor. The computation is sparse (a sparse Cholesky factorisation, as in lme4), so many groups are handled quickly.
 *
 * The functions that take the fit ({@link lmerSummary}, {@link lmerAnova}, {@link lmerContest} and the others) need
 * the object `lmer` returned itself: a copy of it (`structuredClone`, `{ ...fit }`, JSON or `postMessage`) lacks the
 * internal values they use and is a TypeError. The fields of a copy keep their values.
 *
 * @param formula A formula such as `"Reaction ~ Days + (Days | Subject)"`.
 * @param data The data frame: an object of columns.
 * @param options `REML`, `weights`, `offset`, `subset`, `control`, `start`, `naAction`, and `contrasts` and `levels`
 *   as in {@link lm} (see {@link LmerOptions} for the keys accepted).
 *
 * @example
 * ```ts
 * // R: lme4::lmer(y ~ 1 + (1 | g), data)
 * const fit = lmer("y ~ 1 + (1 | g)", {
 *   y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"],
 * });
 * fit.fixef;           // [10.177778]
 * fit.sigma;           // 0.39299
 * fit.varCorr[0].sd;   // [2.1726]
 * fit.ranef[0].levels; // ["a", "b", "c"]
 * fit.ranef[0].values; // [[-0.076939], [2.1982], [-2.1213]]
 * fit.REMLcrit;        // 19.015
 * ```
 *
 * @category Mixed models
 */
export declare function lmer(formula: string, data: DataFrame, options?: LmerOptions): LmerResult;
/**
 * What a fit by {@link lmer} was made from and with (internal: not exported from the package), for the functions that
 * work on a fit beyond its result fields (lmerTest's tests in src/models/lmerTest.ts, the ANOVA tables, the comparison
 * of fits): they need the model's structure, the data object (model comparison requires the same object), the options
 * (to refit, for example by maximum likelihood) and the criterion (so that a refit uses the same one).
 */
export interface LmerInternals {
    /**
     * The structure of the model (X, Z, the terms, the layout of θ, the model frame's rows), with the response replaced
     * by y − X β₀ (see `beta0`): the criterion and every derivative are those of the model, the fixed effects β̂ − β₀.
     * With prior weights or an offset, the whitened structure (src/models/lmer.ts, weightedStructure): y − o and the
     * rows of X, Z and the terms' matrices times √w
     */
    structure: MixedModelStructure;
    /** β₀, the least-squares coefficients of y on X, to be added to the fixed effects computed from `structure` */
    beta0: number[];
    /** The data frame given to lmer (the same object, not a copy: fits are compared on the same data object) */
    data: DataFrame;
    /**
     * A copy of the columns of `data` at the time of the fit, from which the analyses rebuild the model (changes to
     * `data` after the fit changed lmerAnova's type I hypotheses silently)
     */
    snapshot: DataFrame;
    /** The options given to lmer (a copy) */
    options: LmerOptions;
    /** Whether the REML criterion was minimised */
    reml: boolean;
    /** The criterion with its gradient that was minimised (the sparse one, or the injected one of the regression test) */
    criterion: MixedCriterion;
    /** The estimate θ̂ (a copy, unaffected by changes to the result's `theta`) */
    theta: number[];
    /** The fixed effects β̂ (a copy; prediction) */
    fixef: number[];
    /** The random effects b̂ = Λ_θ̂ û, in the order of the columns of Z (a copy; prediction) */
    b: number[];
    /** The residual standard deviation σ̂ (prediction) */
    sigma: number;
    /** The prior weights of the rows used, when weights were given (the structure is then whitened by them) */
    weights?: number[];
    /** The offset of the rows used (the argument and the formula's offset() terms), when there is one */
    offset?: number[];
    /**
     * The structure in the units of the data (X, Z and the terms' matrices unweighted, the response y itself), when the
     * fit has prior weights or an offset (simulateLmer forms its responses from it)
     */
    unweighted?: MixedModelStructure;
}
/**
 * The internals of a fit (see {@link LmerInternals}). Internal. Throws a TypeError for an object that is not a result
 * returned by {@link lmer}.
 */
export declare function lmerInternals(fit: LmerResult): LmerInternals;
/**
 * The exponent of 2 of each column of X whose largest |value| is beyond 2^±500, where the cross-products of X overflow
 * or underflow; 0 for the other columns (internal: lmer's standard errors and lmerTest's quantities)
 */
export declare function extremeColumnExponents(x: readonly (readonly number[])[], p: number): number[];
/**
 * The structure without its rows of prior weight 0 (internal: Kenward-Roger's V, where a row of zeros would be an
 * observation of the residual variance; the groups and their levels are kept). The structure itself when it has none.
 */
export declare function withoutZeroWeightRows(s: MixedModelStructure, weights: readonly number[] | undefined): MixedModelStructure;
/**
 * The ML fit of a REML fit that `caller` needs (internal), an error in its name where the ML criterion has no minimum: lmer's own would
 * advise the REML fit, which there is already
 */
export declare function mlRefit(caller: string, fit: LmerResult, extraStart?: readonly number[]): LmerResult;
/**
 * {@link lmer} with the criterion and its gradient given (internal: not exported from the package). The regression
 * test of the sparse computation fits with the dense reference implementation through it. `extraStart`: θ from which
 * the criterion is minimised too, the lower minimum kept (confintLmer's ML refit of a REML fit, from the REML θ̂).
 */
export declare function lmerWithCriterion(formula: string, data: DataFrame, options: LmerOptions | undefined, criterion: MixedCriterion, extraStart?: readonly number[]): LmerResult;
