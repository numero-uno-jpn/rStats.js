import type { GroupLabel } from "../htest/groups.js";
import { type LevelsOption } from "../internal/levels.js";
import type { DataFrame } from "./modelFrame.js";
import type { CoxphFormulaResult } from "./coxph.js";
import { type SurvfitCoxphFitOptions, type SurvfitCoxphResult } from "./survfitCoxph.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link survdiff}.
 *
 * @category Survival analysis
 */
export interface SurvdiffOptions {
    /** Exponent of the weights S(t-)^rho (pooled Kaplan-Meier estimate just before each event time). Default 0. */
    rho?: number;
    /**
     * The values of the inputs in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value): `status: [<censored value>, <event value>]` codes the status (R's `Surv(time, status == <event
     * value>)`; then any value not listed and not missing is an error), `group: [...]` gives the order of the groups
     * (that of `n`, `obs` and `groups`; every group listed). The empty string is missing. Without it, the status is read
     * by Surv()'s codings and the groups are sorted.
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link survdiff}.
 *
 * @category Survival analysis
 */
export interface SurvdiffResult extends DataUsageResult {
    /** The `rho` of the test's weights S(t-)^rho: 0 the log-rank test, 1 the Peto-Peto modification of Gehan-Wilcoxon */
    rho: number;
    /** Number of observations per group */
    n: number[];
    /** R's names of the groups, `"group=<label>"`, in the order of the sorted labels */
    groups: string[];
    /** Weighted observed number of events per group */
    obs: number[];
    /** Weighted expected number of events per group */
    exp: number[];
    /** Variance matrix of obs - exp (array of rows) */
    var: number[][];
    /** Chi-squared statistic */
    chisq: number;
    /**
     * Degrees of freedom: (number of groups with a positive expected count) - 1, or the rank of the variance matrix of
     * those groups (all but the first) when it is singular
     */
    df: number;
    /** Upper chi-squared tail on `df` degrees of freedom (NaN for df = 0: the data carry no information on the groups) */
    pvalue: number;
    /** Alias of `pvalue`: the same value. */
    pValue: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Confidence interval type of {@link survfit}. The unambiguous prefixes "p", "a", "n", "log-", and "logi" are accepted.
 *
 * @category Survival analysis
 */
export type SurvfitConfType = "log" | "plain" | "log-log" | "logit" | "arcsin" | "none" | "p" | "a" | "n" | "log-" | "logi";
/**
 * Options for {@link survfit}.
 *
 * @category Survival analysis
 */
export interface SurvfitOptions {
    /** Group labels, one per observation: one curve per group. Omitted: a single curve. */
    group?: readonly GroupLabel[];
    /**
     * The values of the inputs in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing). Arrays: `status: [<censored value>, <event value>]` codes the status
     * (R's `Surv(time, status == <event value>)`; any value not listed and not missing is an error) and `group: [...]`
     * gives the order of the curves (every group listed). Formula: the keys are columns; the event column of `Surv()`
     * takes `[<censored value>, <event value>]` (exactly two; a value not listed is missing, its row dropped, as in R)
     * and a grouping column the order of its curves. Without it, the status is read by Surv()'s codings and the
     * groups are sorted.
     */
    levels?: LevelsOption;
    /** Start times for counting-process data; `time` contains the stop times. */
    start?: readonly number[];
    /** Subject identifiers for counting-process data; requires `start`; adjacent split rows are not censorings. */
    id?: readonly (GroupLabel | null)[];
    /** Case weights, non-negative (inverse probability weights need not be integers; not with `stype: 2` and the robust
     * variance). */
    weights?: readonly number[];
    /** Cumulative hazard estimator: 1 Nelson-Aalen, 2 Fleming-Harrington. Default 1. */
    ctype?: 1 | 2;
    /** Survival estimator: 1 Kaplan-Meier, 2 exponential of cumulative hazard. Default 1. */
    stype?: 1 | 2;
    /** Use the infinitesimal-jackknife variance. Default as R: true when some weight is not an integer or `cluster` is
     * given, else false. */
    robust?: boolean;
    /**
     * Cluster labels, one per observation, for the robust variance (R's `cluster`): the influences of the observations of
     * a cluster (a matched set, a centre) are summed before they are squared. Each curve sums over its own observations,
     * so that one-to-one pairs with one member in each group leave the variances as they are without it.
     */
    cluster?: readonly (GroupLabel | null)[];
    /** Restricted-mean upper limit: "common" (default), "individual", "none", or a finite number. */
    rmean?: "none" | "common" | "individual" | number;
    /** Transformation of the pointwise confidence intervals. Default "log". */
    confType?: SurvfitConfType;
    /** Confidence level. Default 0.95. */
    confInt?: number;
    /**
     * Divide the times of the result by this positive number (R's `scale` of `summary.survfit` and `print.survfit`, e.g.
     * 365.25 for days to years): `time`, `rmean`, `seRmean`, `median` and the table's rmean, se(rmean), median and
     * limits. A numeric `rmean` stays in the units of `time`. Default 1.
     */
    scale?: number;
}
/**
 * Result of {@link survfit}: the rows of R's `summary(fit, censored = TRUE)` and the medians.
 *
 * @category Survival analysis
 */
export interface SurvfitResult extends NaActionResult {
    /** Stratum label for every time row. */
    strata: string[];
    /** Distinct observed times, including censoring times. */
    time: number[];
    /** Weighted number at risk just before each time. */
    nRisk: number[];
    /** Weighted number of events at each time. */
    nEvent: number[];
    /** Weighted number censored at each time. */
    nCensor: number[];
    /** Survival estimate: Kaplan-Meier (`stype: 1`) or exp(-cumhaz) (`stype: 2`). */
    surv: number[];
    /** Standard error of the survival estimate (the summary standard error). */
    stdErr: number[];
    /** Alias of `stdErr`. */
    stdError: number[];
    /** Lower pointwise confidence limit of `surv`. */
    lower: number[];
    /** Upper pointwise confidence limit of `surv`. */
    upper: number[];
    /** Cumulative hazard. */
    cumhaz: number[];
    /** Standard error of the cumulative hazard. */
    stdChaz: number[];
    /** Whether the standard error is on the log-survival scale. */
    logse: boolean;
    /** Number of retained records per stratum. */
    n: number[];
    /** Unweighted risk/event/censor counts, present when case weights were supplied. */
    counts?: {
        /** Unweighted number at risk just before each time. */
        nRisk: number[];
        /** Unweighted number of events at each time. */
        nEvent: number[];
        /** Unweighted number censored at each time. */
        nCensor: number[];
    };
    /** Per stratum: the number of records (summary table). */
    records: number[];
    /** Per stratum: the largest number at risk (summary table). */
    nMax: number[];
    /** With `id`: the number of subjects of each curve (R's `n.id`, which the table has in place of `n.max`); NaN without `id`. */
    nId: number[];
    /** Per stratum: the number at risk at the first time (summary table). */
    nStart: number[];
    /** Per stratum: the weighted total number of events (summary table). */
    events: number[];
    /** Restricted mean survival time per stratum (NaN when rmean is "none"). */
    rmean: number[];
    /**
     * Standard error of `rmean` per stratum (NaN when rmean is "none"): Greenwood's, or for a robust curve the
     * infinitesimal jackknife with the same subjects as `stdErr`.
     */
    seRmean: number[];
    /** Per stratum: median, lower median limit, upper median limit. */
    median: number[][];
    /** The stratum names, labelling the rows of `median`. */
    medianRows: string[];
    /** R-style summary table, with column and row names. */
    table: {
        /** The column names of the table. */
        colNames: string[];
        /** The row names, one per stratum. */
        rowNames: string[];
        /** The values, one row per stratum, columns as in `colNames`. */
        table: number[][];
    };
    /** Warnings produced by the fit. */
    warnings: string[];
}
/**
 * Test of the difference between survival curves: the G-rho family of Harrington and Fleming, the log-rank test for
 * `rho = 0`. Equivalent to R's `survival::survdiff()`. As `survdiff(Surv(time, status) ~ group, rho = rho)`.
 *
 * Rows with a missing time, status or group are dropped.
 *
 * @param time Follow-up times, or stop times when `options.start` is supplied.
 * @param status The event indicator, coded as R's `Surv()` reads it: 0/1 (1 an event), 1/2 (2 an event; the coding when
 *   the largest value is 2) or true/false (true an event); any other value is an error. With `levels.status`, any two
 *   values (such as `"alive"` and `"dead"`).
 * @param group Group labels, one per observation (in the order of `levels.group` when given).
 * @param options See {@link SurvdiffOptions}.
 *
 * @example
 * ```ts
 * const r = survdiff([1, 2, 3, 4, 5, 6], [1, 1, 0, 1, 1, 1], ["a", "b", "a", "b", "a", "b"]);
 * r.chisq;  // 0.073903
 * r.pvalue; // 0.78574
 * ```
 *
 * @category Survival analysis
 */
export declare function survdiff(time: readonly number[], status: readonly (number | string | boolean | null)[], group: readonly (GroupLabel | null)[], options?: SurvdiffOptions): SurvdiffResult;
/**
 * The median of a curve over the rows of a stratum, as survival's survmean (minmin): of the points that are not NaN
 * and lie below 0.5 + sqrt(eps), the first time, or, if the curve equals 0.5 (within sqrt(eps)) there and a later such
 * point is lower, the midpoint between that time and the time of the first lower point. NaN if there is no such point.
 */
export declare function curveMedian(time: readonly number[], curve: readonly number[]): number;
/**
 * Kaplan-Meier or exponential cumulative-hazard estimate with pointwise confidence intervals, medians and restricted means.
 * Equivalent to R's `survival::survfit()`. Supports right-censored and counting-process data, Nelson-Aalen and Fleming-Harrington cumulative hazards,
 * integer case weights, infinitesimal-jackknife standard errors and all six confidence transformations.
 *
 * Rows with a missing time, status, group, id or weight are dropped. With `start`, the risk set at t is
 * `start < t <= time`; without `id`, each split row ending without an event is a censoring. With `id`, a row
 * followed by another row for the same subject at the same boundary is not a censoring.
 *
 * @param time Follow-up times, or stop times when `options.start` is supplied.
 * @param status The event indicator, coded as R's `Surv()` reads it: 0/1 (1 an event), 1/2 (2 an event; the coding when
 *   the largest value is 2) or true/false (true an event); any other value is an error. With `levels.status`, any two
 *   values (such as `"alive"` and `"dead"`).
 * @param options See {@link SurvfitOptions}.
 * @returns Time-row estimates, pointwise limits, per-stratum medians and restricted-mean summaries.
 *
 * @example
 * ```ts
 * survfit([1, 2, 2, 3, 4], [1, 1, 0, 1, 0]).surv; // [0.8, 0.6, 0.3, 0.3]
 * ```
 *
 * @category Survival analysis
 */
export declare function survfit(time: readonly number[], status: readonly (number | string | boolean | null)[], options?: SurvfitOptions): SurvfitResult;
/**
 * Kaplan-Meier curves from a formula. The call followed is `survfit(Surv(time, status) ~ g, data)`: one curve per
 * combination of the right-hand side's variables present (columns or calls such as `factor(g)`, `strata(g)`), named
 * as R (`"sex=1"`, `"sex=1, ph.ecog=0"`, `"factor(sex)=1"`, `"strata(sex)=sex=1"`), in the order of the first
 * variable, then the next; `~ 1` gives one curve. The response is `Surv(time, status)` or `Surv(start, stop, status)`.
 *
 * @param formula A formula such as `"Surv(time, status) ~ sex"`.
 * @param data The data frame: an object of columns.
 * @param options The options of the matrix form other than `group` and `start`; weights as an array parallel to the
 *   rows of `data` or a column name.
 *
 * @example
 * ```ts
 * const d = { time: [1, 2, 2, 3, 4, 5], status: [1, 1, 0, 1, 0, 1], g: ["a", "b", "a", "b", "a", "b"] };
 * survfit("Surv(time, status) ~ g", d).table.rowNames; // ["g=a", "g=b"]
 * ```
 */
export declare function survfit(formula: string, data: DataFrame, options?: SurvfitFormulaOptions): SurvfitResult;
/**
 * Predicted survival curves of a Cox model fitted from a formula: the same as {@link survfitCoxph} on the fit (R's
 * `survfit(coxph(...), newdata)`).
 *
 * @param fit A Cox model fitted from a formula.
 * @param options See {@link SurvfitCoxphFitOptions}; `newdata` supplies covariate profiles as a data frame.
 */
export declare function survfit(fit: CoxphFormulaResult, options?: SurvfitCoxphFitOptions): SurvfitCoxphResult;
/**
 * Options of {@link survfit} with a formula.
 *
 * @category Survival analysis
 */
export interface SurvfitFormulaOptions extends Omit<SurvfitOptions, "group" | "start" | "weights" | "id" | "cluster">, NaActionOptions {
    /** Case weights: an array parallel to the rows of `data`, or the name of a column. */
    weights?: readonly (number | null)[] | Float64Array | string;
    /** Subject identifiers (counting-process data): an array parallel to the rows of `data`, or the name of a column. */
    id?: readonly (GroupLabel | null)[] | string;
    /** Cluster labels for the robust variance: an array parallel to the rows of `data`, or the name of a column. */
    cluster?: readonly (GroupLabel | null)[] | string;
}
