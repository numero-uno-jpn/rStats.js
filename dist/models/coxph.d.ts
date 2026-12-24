import { cholSolveLdl as cholSolve } from "../internal/denseHelpers.js";
export { cholSolve };
import type { GroupLabel } from "../htest/groups.js";
import { type LevelsOption } from "../internal/levels.js";
import { designBasis } from "./designBasis.js";
import type { DataFrame, FrameVariable } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import { type SurvFormulaInfo } from "./survivalFormula.js";
import type { FormulaModelInfo } from "./formulaPredict.js";
import { type CoxphFrailty } from "./frailty.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
/**
 * Control of the Newton-Raphson iterations of {@link coxph} (R's `coxph.control`).
 *
 * @category Survival analysis
 */
export interface CoxphControl {
    /** Convergence tolerance on the relative change of the log partial likelihood. Default 1e-9. */
    eps?: number;
    /** Maximum number of iterations. Default 20. */
    iterMax?: number;
    /** Tolerance of the pivots of the Cholesky factorisation. Default 2^-39 (eps^0.75 for the machine eps 2^-52). */
    tolerChol?: number;
    /** Tolerance of the check for infinite coefficients. Default sqrt(`eps`). */
    tolerInf?: number;
    /** Whether to merge event times (and start/stop times for counting-process data) within the tolerance of aeqSurv. Default true. */
    timefix?: boolean;
}
/**
 * Options for {@link coxph}.
 *
 * @category Survival analysis
 */
export interface CoxphOptions {
    /** Start times for counting-process data; when present, time is the stop time. */
    start?: readonly number[];
    /**
     * The values of the inputs in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing). Arrays: `status: [<censored value>, <event value>]` codes the status
     * (R's `Surv(time, status == <event value>)`; any value not listed and not missing is an error). Formula: the keys
     * are columns; the event column of `Surv()` takes `[<censored value>, <event value>]` (exactly two; a value not
     * listed is missing, its row dropped, as in R), a factor or `strata()` column the order of its levels (the first
     * the reference). Without it, the status is read by Surv()'s codings and factor levels are sorted.
     */
    levels?: LevelsOption;
    /**
     * Subject identifiers (R's `id`), one per observation; missing identifiers drop their rows. `nId` is the number of
     * distinct identifiers among the rows used. When an identifier has more than one event among the rows used, the
     * variance is the robust one by default (see `robust`), and the robust variance is clustered by identifier unless
     * `cluster` is given, with or without `start` (as R; before 1.46.0 only with `start`).
     */
    id?: readonly (GroupLabel | null)[];
    /**
     * Handling of tied event times. Default `"efron"`. `"exact"` is the exact (discrete-time, conditional logistic)
     * partial likelihood: the sum over all subsets of the tied size of the risk set, O(m d p^2) per event time (m at risk,
     * d tied events); case weights and the robust variance are errors, and so are the score, dfbeta, Schoenfeld and
     * scaled Schoenfeld residuals, `coxZph` and a frailty term (as R); a risk set so large that the sum overflows is an
     * error.
     */
    ties?: "efron" | "breslow" | "exact";
    /** Case weights (positive). A weight that is not an integer switches the robust variance on (see `robust`). */
    weights?: readonly number[];
    /** Stratum labels, one per observation: a separate baseline hazard per stratum. */
    strata?: readonly (GroupLabel | null)[];
    /** Starting coefficients. Default 0. */
    init?: readonly number[];
    /** See {@link CoxphControl}. */
    control?: CoxphControl;
    /** Covariates whose values all lie in this set are neither centred nor scaled. Default `[-1, 0, 1]`. */
    nocenter?: readonly number[];
    /** Confidence level of the intervals of exp(coef). Default 0.95. */
    confLevel?: number;
    /**
     * Whether to use the robust (Lin-Wei sandwich) variance. Default as R: `true` when `cluster` is given, an `id` has
     * more than one event among the rows used, or some case weight is not an integer, else `false`. With `false` a
     * `cluster` is ignored (with R's warning).
     */
    robust?: boolean;
    /**
     * Cluster labels, one per observation, for the robust variance (R's `cluster`): the observations of a cluster are
     * treated as correlated. Rows with a missing label (`null` or NaN) are dropped, like rows with a missing stratum.
     * `id` supplies the subject clusters when `cluster` is absent (with or without `start`; before 1.46.0 only with
     * `start`). Without either, each row is its own cluster for the default robust variance of non-integer weights. At
     * least two clusters are needed.
     */
    cluster?: readonly (GroupLabel | null)[];
}
/**
 * A test statistic with its degrees of freedom and upper chi-squared tail.
 *
 * @category Survival analysis
 */
export interface CoxphTest {
    /** The chi-squared statistic (R's `test`). */
    statistic: number;
    /** Degrees of freedom (R's `df`). */
    df: number;
    /** Upper chi-squared tail (R's `pvalue`). */
    pValue: number;
}
/**
 * The processed data of a coxph fit that {@link coxZph} uses (the result's field `coxZphData`); all row arrays are in
 * the fit's used-input order unless named sorted.
 *
 * @category Survival analysis
 */
export interface CoxphZphData {
    time: number[];
    start?: number[];
    status: boolean[];
    weights: number[];
    strata?: GroupLabel[];
    x: number[][];
    sortedToInput: number[];
    sortedTime: number[];
    sortedStart?: number[];
    sortedEvent: boolean[];
    sortedWeight: number[];
    sortedX: number[][];
    /** The offset of each sorted observation (an `offset()` term); absent: 0 */
    sortedOffset?: number[];
    stratumIndex: number[];
    stratumEnd: boolean[];
    betaScaled: number[];
    inverseCovariateScale: number[];
    weightExp: number;
    ties: "efron" | "breslow" | "exact";
    /**
     * For a fit made in the orthogonal basis of nearly collinear covariates: the rows of the basis Q and the upper
     * triangular R with `sortedX` = Q R + (a constant of the stratum), the coefficients in the basis and the offset of
     * each sorted observation there
     */
    basis?: {
        x: number[][];
        r: number[][];
        beta: number[];
        offset?: number[];
    };
}
/**
 * Result of {@link coxph}.
 *
 * @category Survival analysis
 */
export interface CoxphResult extends NaActionResult {
    /** The processed data that {@link coxZph} uses (plain data: a copy of the fit works). R has no such element. */
    coxZphData?: CoxphZphData;
    /** Coefficients (NaN for R's NA: an aliased column or one whose information fell below the tolerance) */
    coefficients: number[];
    /**
     * Variance matrix of the coefficients (array of rows): the robust variance when `usedRobust` (R's `var`), else the
     * model-based one
     */
    var: number[][];
    /** Log partial likelihood at the starting values and at the end */
    loglik: [number, number];
    /** The score test statistic at the starting values */
    score: number;
    /** The Wald statistic of the non-NA coefficients (against `init` when given) */
    wald: number;
    /** Number of iterations (`iterMax + 1` for right-censored fits, `iterMax` for counting-process fits when they ran out). */
    iter: number;
    /** The means used to centre the covariates (0 for the columns not centred) */
    means: number[];
    /** Number of observations used */
    n: number;
    /** Number of events */
    nevent: number;
    /** Number of distinct subjects, only when id was supplied. */
    nId?: number;
    /** Linear predictors (centred by the means), one per observation used, in input order */
    linearPredictors: number[];
    /**
     * Model-based (naive) standard errors of the coefficients, also when `usedRobust` (R's column `se(coef)`; the robust
     * ones are `robustSe`)
     */
    se: number[];
    /** Wald z statistics (coefficient / `robustSe` when `usedRobust`, else / `se`) */
    z: number[];
    /** Two-sided p-values `Pr(>|z|)` */
    p: number[];
    /** Alias of `se`: the same array. */
    stdError: number[];
    /** Alias of `z`: the same array. */
    zValue: number[];
    /** Alias of `p`: the same array. */
    pValue: number[];
    /** Lower confidence limits of exp(coef) (from `robustSe` when `usedRobust`) */
    lower: number[];
    /** Upper confidence limits of exp(coef) (from `robustSe` when `usedRobust`) */
    upper: number[];
    /** Confidence level of `lower` and `upper`, copied from the fit option (default 0.95). */
    confLevel?: number;
    /** Likelihood ratio test */
    logtest: CoxphTest;
    /** Score (log-rank) test */
    sctest: CoxphTest;
    /** Wald test (with the robust variance when `usedRobust`) */
    waldtest: CoxphTest;
    /** R^2 (1 - exp(-logtest / n)) and its maximum (1 - exp(2 loglik[0] / n)) */
    rsq: {
        /** R^2, 1 - exp(-logtest / n) (R's `rsq`). */
        rsq: number;
        /** Its maximum, 1 - exp(2 loglik[0] / n) (R's `maxrsq`). */
        maxrsq: number;
    };
    /**
     * Whether the robust variance was used (R's `used.robust`). False also when it was asked for but there is nothing to
     * compute it from (no events, or every coefficient NaN), as R.
     */
    usedRobust: boolean;
    /** The model-based variance (R's `naive.var`); only when `usedRobust`. */
    naiveVar?: number[][];
    /** Robust standard errors, the square roots of the diagonal of `var` (R's `robust se`); only when `usedRobust`. */
    robustSe?: number[];
    /** The robust score test statistic at `init` (R's `rscore`); only when `usedRobust`. */
    rscore?: number;
    /** The robust score test (R's `robscore`: `rscore`, the number of non-NaN coefficients); only when `usedRobust`. */
    robscore?: CoxphTest;
    /** R's warnings, each once, in order of first appearance. */
    warnings: string[];
    /**
     * The variance `var` in units of powers of 2, var_ab = unit_ab 2^(exp_a + exp_b) (representable where `var` is
     * not, covariates near 1e±300): `emmeans` uses it. R has no such element.
     */
    varUnits?: CoxphVarUnits;
    /** What {@link coxphResiduals} refits from (plain data: a copy of the fit works). R has no such element. */
    residualInputs?: CoxphResidualInputs;
}
/**
 * A variance in units of powers of 2: V_ab = unit_ab 2^(exp_a + exp_b).
 *
 * @category Survival analysis
 */
export interface CoxphVarUnits {
    unit: number[][];
    exp: number[];
    /** The model-based variance of a robust fit in units too, where it leaves the double range */
    naive?: {
        unit: number[][];
        exp: number[];
    };
    /**
     * For a fit made in the orthogonal basis of nearly collinear covariates (x + I(x^2) of a calendar year): the variance
     * there, with `r` upper triangular and V_ab = [r^-1 unit r^-T]_ab 2^(exp_a + exp_b); the variance of a linear
     * function taken from it keeps the digits that V has lost. `naive`: the model-based one of a robust fit
     */
    basis?: {
        r: number[][];
        unit: number[][];
        naive?: number[][];
    };
}
/** The data of the fit, sorted by stratum and time */
interface SortedData {
    time: number[];
    /** Merged start times for counting-process data; absent for right-censored data. */
    start?: number[];
    event: boolean[];
    weight: number[];
    /** Centred and scaled covariates, one row per observation */
    x: number[][];
    /** Whether the observation is the last of its stratum */
    stratumEnd: boolean[];
    /** The offset of each observation (an `offset()` term of the formula), added to its linear predictor; absent: 0 */
    offset?: number[];
    /**
     * The weights are those of the fit divided by 2^c (c = 0 unless the largest is 2^64 or more), and this is c ln 2:
     * evaluate then gives the log partial likelihood, the score and the information divided by 2^c
     */
    logUnit: number;
}
/**
 * Generalised Cholesky factorisation M = L D L' in place (D on the diagonal, L below it), pivots below the tolerance
 * set to 0. Returns the rank (negative when M is not non-negative definite).
 */
export declare function cholFactor(m: number[][], tol: number): number;
/** Solves M y = b with the factor of {@link cholFactor} (0 for the dropped pivots) */
/** The (generalised) inverse from the factor of {@link cholFactor}, in place; returns the full symmetric matrix */
export declare function cholInverse(m: number[][]): number[][];
/**
 * Whether the values other than 0 of some covariate lie far from 0 for their range (a year, a date, their squares and
 * their products with 0/1 columns): the middle of the range more than 8 half-ranges from 0
 * @internal
 */
export declare function hasFarColumn(x: readonly (readonly number[])[]): boolean;
/**
 * The orthogonal basis of the scaled covariates centred within the strata; `smallest` is the least share of a centred
 * column, not aliased, that lies outside the columns before it.
 * @internal
 * @param centres the constants taken out of the scaled covariates before
 */
export declare function stratumBasis(data: Pick<SortedData, "x" | "stratumEnd" | "time" | "start" | "event">, centres: readonly number[]): {
    basis: ReturnType<typeof designBasis>;
    centred: number[][];
    centre: number[][];
    sizes: number[];
    smallest: number;
};
/**
 * Cox proportional hazards regression. Equivalent to R's `survival::coxph()`. As
 * `coxph(Surv(time, status) ~ x ...)` for right-censored data and `coxph(Surv(start, stop, status) ~ x ...)` for
 * counting-process data (with the option `start`), with the values of `summary(fit)`.
 * With `robust` (by default when `cluster` is given, an `id` has more than one event among the rows used, or a case
 * weight is not an integer) the variance is the robust (Lin-Wei sandwich) one, summed over the clusters (each
 * observation its own cluster without `cluster` or `id`), as R:
 * `var` is the robust variance and `naiveVar` the model-based one; `se` (and `stdError`) stay the model-based standard
 * errors (R's `se(coef)`), while `z`, `p`, the intervals `lower`/`upper`, `wald` and `waldtest` use the robust ones
 * (`robustSe`); `robscore` is the robust score test at `init`. The likelihood ratio and score tests and the R^2 ignore
 * the clustering.
 *
 * Rows with a missing time, status, covariate, weight, stratum, cluster or id are dropped. With `start`, the time is
 * the stop time and the risk set is `start < t <= stop`; start and stop times are merged together unless
 * `control.timefix` is false. Counting-process means are unweighted; right-censored means are weighted. With `id`,
 * `nId` reports distinct subjects; `rsq` still uses the number of rows. R's warnings are returned in `warnings`.
 *
 * @param time Follow-up/stop times; with `start`, these are the stop times.
 * @param status The event indicator, coded as R's `Surv()` reads it: 0/1 (1 an event), 1/2 (2 an event; the coding when
 *   the largest value is 2) or true/false (true an event), with or without `start`; any other value is an error. With
 *   `levels.status`, any two values (such as `"alive"` and `"dead"`).
 * @param x The covariate matrix, one row per observation (at least one column).
 * @param options See {@link CoxphOptions}.
 * @throws TypeError if `robust` or `control.timefix` is not a boolean. RangeError for invalid arguments, among them
 * an infinite weight, an interval with `start >= stop`, and a robust variance with fewer than two clusters.
 *
 * @example
 * ```ts
 * const fit = coxph([5, 3, 8, 1, 9, 4], [1, 1, 0, 1, 0, 1], [[1.2], [0.3], [-0.5], [2], [0.7], [0.1]]);
 * fit.coefficients;   // [1.0324]
 * fit.logtest.pValue; // 0.18817
 * ```
 *
 * @category Survival analysis
 */
export declare function coxph(time: readonly number[], status: readonly (number | string | boolean | null)[], x: readonly (readonly number[])[], options?: CoxphOptions): CoxphResult;
/**
 * Fit a Cox proportional hazards model from a formula. The call followed is `coxph(Surv(time, status) ~ ..., data)`:
 * the response `Surv(time, status)` (status 0/1, 1/2 or logical, or an expression such as `status == 2`) or
 * `Surv(start, stop, status)`; on the right, any terms of a model formula (calls such as `log(x)`, `poly(x, 2)`,
 * `ns(x, df = 3)`, factors, interactions, `.`), `strata(g)` (one or more variables, crossed; no coefficient) and
 * `cluster(id)` (the robust variance, as the option `cluster`). Factors are coded as with an intercept, which the Cox
 * model then leaves out. Rows with a missing value are dropped (`rows` lists those used).
 *
 * @param formula A formula such as `"Surv(time, status) ~ age + factor(ph.ecog) + strata(sex)"`.
 * @param data The data frame: an object of columns.
 *
 * @param options See {@link CoxphFormulaOptions}.
 *
 * @example
 * ```ts
 * const d = { time: [5, 3, 8, 1, 9, 4], status: [2, 2, 1, 2, 1, 2], x: [1.2, 0.3, -0.5, 2, 0.7, 0.1] };
 * const fit = coxph("Surv(time, status) ~ x", d);
 * fit.coefNames;    // ["x"]
 * fit.coefficients; // [1.0324]
 * ```
 */
export declare function coxph(formula: string, data: DataFrame, options?: CoxphFormulaOptions): CoxphFormulaResult;
/**
 * What {@link coxphResiduals} refits from (the result's field `residualInputs`): the arrays and options of the fit (in
 * rStats.js's matrix form), the number of rows of the caller's data and the data row of each array entry (formula
 * fits), and the labels that `collapse: true` sums over. `unsupported` names the kind of fit whose residuals are not
 * computed.
 *
 * @category Survival analysis
 */
export interface CoxphResidualInputs {
    time: readonly number[];
    status: readonly number[];
    x: readonly (readonly number[])[];
    options: CoxphOptions;
    offset?: readonly number[];
    nInput: number;
    dataRows?: readonly number[];
    cluster?: readonly (GroupLabel | null)[];
    /** The order of the cluster labels (formula fits: R's factor levels) */
    clusterLevels?: readonly string[];
    id?: readonly (GroupLabel | null)[];
    unsupported?: string;
}
/**
 * Options of {@link coxph} with a formula: those of the matrix form without the arrays the formula gives (`start`,
 * `strata`, `cluster`, `id`), weights as an array parallel to the rows of `data` or a column name, and the coding of
 * factors.
 *
 * @category Survival analysis
 */
export interface CoxphFormulaOptions extends Omit<CoxphOptions, "start" | "strata" | "cluster" | "id" | "weights" | "nocenter">, NaActionOptions {
    /**
     * The time-transform functions of the formula's tt() terms (R's `tt`): one function, or one per tt() term in their
     * order. Each is called once with the covariate's values and the event times at which they are taken (equal-length
     * arrays, one entry per row at risk at each event time) and returns the transformed values, as R's
     * `tt(x, t, ...)` (e.g. `(x, t) => x.map((v, i) => v * Math.log(t[i] + 20))`). The fit is that of the data split at
     * every event time (R's computation; its `n` and `nevent` are those of the original rows, its linear predictors one
     * per split row, as R's).
     */
    tt?: TimeTransform | readonly TimeTransform[];
    /** Case weights: an array parallel to the rows of `data`, or the name of a column. */
    weights?: readonly (number | null)[] | Float64Array | string;
    /**
     * Subject identifiers (R's `id`; 1.46.0): an array parallel to the rows of `data`, or the name of a column. As the
     * option `id` of the matrix form: the rows with a missing id are dropped (an error with `naAction: "fail"`), `nId` is
     * the number of distinct ids among the rows used (R's `n.id`), and when an id has more than one event among the rows
     * used the variance is the robust one by default, clustered by id unless the formula has a `cluster()` term. With
     * `Surv(start, stop, status)`, `dataUsage` counts the subjects (its part `subject`). Not with a frailty() or tt() term.
     */
    id?: readonly (GroupLabel | null)[] | string;
    /** A contrast per factor (default `"contr.treatment"`). */
    contrasts?: Record<string, ContrastName>;
}
/**
 * Result of {@link coxph} with a formula: that of the matrix form with the names of the formula.
 *
 * @category Survival analysis
 */
export interface CoxphFormulaResult extends CoxphResult {
    /** The formula. */
    formula: string;
    /** The coefficients' names, such as `"age"`, `"factor(ph.ecog)1"`, `"poly(age, 2)1"`. */
    coefNames: string[];
    /** The terms' labels (strata() terms included, as R; cluster() left out). */
    termLabels: string[];
    /** The term of each coefficient (1-based). */
    assign: number[];
    /** 0-based rows of the data used. */
    rows: number[];
    /** The names of the strata (`"sex=1"`, `"sex=1, ph.ecog=0"`), with strata() terms. */
    strataNames?: string[];
    /** With strata() of factor or character variables only: the strata's labels by their levels alone (R's short labels, the names survfit uses). */
    strataShort?: string[];
    /**
     * The frailty term, with a frailty() term in the formula (1.26.0). The fit's other values are then those of the
     * fixed coefficients of the penalized fit: `var` the fixed block of the inverse penalized information (R's `var`),
     * `var2` the sandwich H⁻¹ I H⁻¹ (R's `var2`, whose roots are the printout's `se2`), `coefDf` the coefficients'
     * degrees of freedom; `loglik` the null and the final (unpenalized) partial likelihood; `logtest` the likelihood
     * ratio on the total degrees of freedom; the score test, the robust variance and the R² are not computed (NaN).
     */
    frailty?: CoxphFrailty;
    /** With a frailty term: H⁻¹ I H⁻¹ of the fixed coefficients (R's `var2`). */
    var2?: number[][];
    /** With a frailty term: the degrees of freedom of each fixed coefficient (R's `df`, var2 / var). */
    coefDf?: number[];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /** The formula's coefficient names, terms and strata, for the predictions on new data and `coxZph`. R has no such element. */
    survInfo?: SurvFormulaInfo;
    /** The model frame that `survfit` and `coxphForestData` use (absent with frailty or tt() terms). R has no such element. */
    coxFrame?: CoxphFrame;
}
/**
 * A time-transform function of {@link CoxphFormulaOptions}: the transformed covariate at the given times.
 *
 * @category Survival analysis
 */
export type TimeTransform = (x: readonly number[], t: readonly number[]) => readonly number[];
/**
 * The model frame of a coxph formula fit that `survfit` and `coxphForestData` use (the result's field `coxFrame`; the
 * arrays and options are those of `residualInputs`): whether the formula has an offset() term, the terms (their
 * labels, and each term's variables as indices into `variables`) and the variables of the rows used.
 *
 * @category Survival analysis
 */
export interface CoxphFrame {
    hasOffset: boolean;
    termLabels: string[];
    terms: number[][];
    variables: FrameVariable[];
}
/** @internal The model frame, arrays and options of a coxph formula fit (for survfit on the fit) */
export declare function coxphFrameOf(fit: object): {
    frame: CoxphFrame;
    time: readonly number[];
    status: readonly number[];
    x: readonly (readonly number[])[];
    options: CoxphOptions;
} | undefined;
/**
 * The fit of {@link coxph}, plus the score and dfbeta residuals (computed with the robust variance, or when
 * `collectResiduals`; {@link coxphResiduals}): R's `residuals(fit, type = "score")` (unweighted) and
 * `residuals(fit, type = "dfbeta")` (weighted, with the model-based variance), one row per observation used, in input
 * order (`keep`, the indices of those observations). Counting-process fixtures also compare the final score vector
 * and convergence flag.
 *
 * @internal
 */
export declare function fitCoxph(time: readonly number[], status: readonly number[], x: readonly (readonly number[])[], options?: CoxphOptions, collectResiduals?: boolean, offset?: readonly number[]): {
    result: CoxphResult;
    scoreResiduals?: number[][];
    dfbeta?: number[][];
    first?: number[];
    converged?: boolean;
    keep: number[];
};
