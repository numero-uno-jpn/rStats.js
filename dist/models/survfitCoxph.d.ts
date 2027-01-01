import { type CoxphFormulaResult, type CoxphOptions, type CoxphResult } from "./coxph.js";
import type { DataFrame } from "./modelFrame.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link survfitCoxph}: those of {@link coxph} for the fit (without `id` and `cluster`; `start` for
 * counting-process data and `strata` for a stratified baseline are supported), and of the curves.
 *
 * @category Survival analysis
 */
export interface SurvfitCoxphOptions extends Omit<CoxphOptions, "id" | "cluster"> {
    /** Covariate profiles (rows of the columns of `x`), one curve each. Default: one curve at the means of the fit. */
    newdata?: readonly (readonly number[])[];
    /** Transformation of the pointwise confidence intervals: `"log"` (default), `"log-log"`, `"plain"` or `"none"`. */
    confType?: "log" | "log-log" | "plain" | "none";
    /** Confidence level of the curves. Default 0.95. */
    confInt?: number;
    /** Times at which to read the curves, as R's `summary(fit, times)`. */
    times?: readonly number[];
    /**
     * Divide the times of the result by this positive number (R's `scale` of `summary.survfit`, e.g. 365.25 for days to
     * years): `time`, `median` and the times of `at`. `times` stay in the units of the data. Default 1.
     */
    scale?: number;
}
/**
 * Result of {@link survfitCoxph}: the rows of R's `survfit(fit, newdata)` (one column of `surv` per profile).
 *
 * @category Survival analysis
 */
export interface SurvfitCoxphResult extends DataUsageResult {
    /** The Cox fit. */
    fit: CoxphResult;
    /** Distinct observed times, events and censorings. */
    time: number[];
    /** Weighted number at risk just before each time. */
    nRisk: number[];
    /** Weighted number of events at each time. */
    nEvent: number[];
    /** Weighted number censored at each time. */
    nCensor: number[];
    /** Survival per curve and time: `surv[curve][row]` (exp(−cumhaz), R's for a Cox fit). */
    surv: number[][];
    /** Standard error of the cumulative hazard (of −log S), per curve and time (with the fit's variance of the
     * coefficients: the robust one when the fit uses it). */
    stdErr: number[][];
    /** Lower pointwise limits, per curve and time. */
    lower: number[][];
    /** Upper pointwise limits, per curve and time. */
    upper: number[][];
    /** Cumulative hazard, per curve and time. */
    cumhaz: number[][];
    /** One row of the median and its lower and upper limits (NaN when not reached) per curve, as R's `summary()$table`; with
     * strata, per curve and stratum (the strata of the first curve first: row `curve * strata + stratum`). */
    median: number[][];
    /** With strata: the stratum of each row of `time`, `surv` etc. (the curves of the strata one after another, as R). */
    strata?: string[];
    /** With strata: the names of the strata, in the order of their rows. */
    strataNames?: string[];
    /** With strata: R's table columns per stratum (records, n.max, n.start, events). */
    strataSummary?: {
        name: string;
        records: number;
        nMax: number;
        nStart: number;
        events: number;
    }[];
    /** Number of records. */
    records: number;
    /** The weighted number at the start (R's n.start; with strata, the sum over the strata). */
    nStart: number;
    /** The weighted number of events. */
    events: number;
    /** With `times`: the curves read at those times (R's `summary(fit, times)`). */
    at?: SurvfitCoxphAt;
    /** R's warnings, each once. */
    warnings: string[];
}
/**
 * The curves of {@link survfitCoxph} read at given times (R's `summary(fit, times)`).
 *
 * @category Survival analysis
 */
export interface SurvfitCoxphAt {
    /** The times (those not after the last observed time). */
    time: number[];
    /** Survival per curve and time. */
    surv: number[][];
    /** Standard error of the cumulative hazard per curve and time. */
    stdErr: number[][];
    /** Lower pointwise limits per curve and time. */
    lower: number[][];
    /** Upper pointwise limits per curve and time. */
    upper: number[][];
    /** Weighted number at risk at each time. */
    nRisk: number[];
    /** Weighted number of events since the previous time. */
    nEvent: number[];
    /** With strata: the stratum of each row (each stratum read at the times up to its last time). */
    strata?: string[];
}
/**
 * Predicted survival curves of a Cox model for covariate profiles (adjusted survival curves). Equivalent to R's
 * `survival::survfit.coxph()`. The call followed is
 * `survfit(coxph(Surv(time, status) ~ ..., weights, robust = TRUE), newdata)`.
 *
 * The baseline cumulative hazard is Breslow's (with `ties: "breslow"`) or its Efron form for tied events (the default
 * `"efron"`), with case weights; the curve of a profile z is exp(−exp((z − means) b) Λ0(t)). The standard error is
 * that of the cumulative hazard (Tsiatis), with the fit's variance of the coefficients (the robust one when the fit
 * uses it, as R; with non-integer weights coxph uses it by default). With `strata`, one baseline hazard per stratum and the curves of every stratum for each profile (rows one stratum after another, as R);
 * with `start`, counting-process data ((start, stop] risk sets). Offsets and clusters are not supported.
 * @param time Follow-up times for the Cox model.
 * @param status The event indicator, coded as R's `Surv()` reads it: 0/1 (1 an event), 1/2 (2 an event; the coding when
 *   the largest value is 2) or true/false (true an event); any other value is an error. With `levels.status`, any two
 *   values.
 * @param x Numeric covariate matrix, one row per observation.
 * @param options See {@link SurvfitCoxphOptions}; `newdata` supplies covariate profiles for the predicted curves.
 * @category Survival analysis
 * @example
 * ```ts
 * const s = survfitCoxph([5, 3, 8, 1, 9, 4], [1, 1, 0, 1, 0, 1], [[0], [1], [0], [1], [0], [1]], { newdata: [[0], [1]] });
 * s.surv[1]; // [0.7165313106444244, 0.43459820864631604, 0.15987974627276413, 0, 0, 0] (the profile x = 1)
 * ```
 */
export declare function survfitCoxph(time: readonly number[], status: readonly (number | string | boolean | null)[], x: readonly (readonly number[])[], options?: SurvfitCoxphOptions): SurvfitCoxphResult;
/**
 * Predicted survival curves of a Cox model fitted from a formula (R's `survfit(fit, newdata)`): `newdata` is a data
 * frame with the formula's variables (its calls reuse what they learned in the fit); without it, one curve at the
 * means. The fit's own options (ties, weights) are used. Strata and counting-process data are supported; clusters and offsets are not.
 *
 * @example
 * ```ts
 * const fit = coxph("Surv(time, status) ~ x", { time: [5, 3, 8, 1, 9, 4], status: [1, 1, 0, 1, 0, 1], x: [0, 1, 0, 1, 0, 1] });
 * survfitCoxph(fit, { newdata: { x: [0, 1] } }).surv[1]; // the profile x = 1
 * ```
 * @param fit A Cox model fitted from a formula.
 * @param options See {@link SurvfitCoxphFitOptions}; `newdata` supplies covariate profiles as a data frame.
 */
export declare function survfitCoxph(fit: CoxphFormulaResult, options?: SurvfitCoxphFitOptions): SurvfitCoxphResult;
/**
 * Options of {@link survfitCoxph} on a fit from a formula.
 *
 * @category Survival analysis
 */
export interface SurvfitCoxphFitOptions {
    /** Covariate profiles: a data frame with the formula's variables, one curve per row. Default: one curve at the means. */
    newdata?: DataFrame;
    /** Transformation of the pointwise confidence intervals: `"log"` (default), `"log-log"`, `"plain"` or `"none"`. */
    confType?: "log" | "log-log" | "plain" | "none";
    /** Confidence level of the curves. Default 0.95. */
    confInt?: number;
    /** Times at which to read the curves. */
    times?: readonly number[];
    /**
     * Divide the times of the result by this positive number (R's `scale` of `summary.survfit`, e.g. 365.25 for days to
     * years): `time`, `median` and the times of `at`. `times` stay in the units of the data. Default 1.
     */
    scale?: number;
}
