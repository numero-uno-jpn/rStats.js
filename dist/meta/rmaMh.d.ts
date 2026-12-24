import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The tables of a fit as given (the field `mhTables` of an rma.mh or rma.peto fit: for the plot data, labbePlotData and
 * baujatPlotData).
 *
 * @category Meta-analysis
 */
export interface RmaTables {
    a: number[];
    b: number[];
    c: number[];
    d: number[];
    options: RmaMhOptions;
    measure: RmaMhMeasure | "PETO";
}
/** The tables behind an rma.mh or rma.peto fit (its field `mhTables`). @internal */
export declare function rmaTablesOf(fit: RmaMhResult): RmaTables | undefined;
/** When the continuity correction is added: to the tables with a zero cell, to all, to all if any has one, or never.
 * @category Meta-analysis
 */
export type RmaCorrectionTo = "only0" | "all" | "if0all" | "none";
/** Effect-size measure of {@link rmaMh}.
 * @category Meta-analysis
 */
export type RmaMhMeasure = "OR" | "RR" | "RD" | "IRR" | "IRD";
/** The data and corrections shared by {@link rmaMh} and {@link rmaPeto}.
 * @category Meta-analysis
 */
export interface RmaTableOptions {
    /** The 2x2 tables: events of group 1 (with bi, ci, di; or with ci, n1i, n2i). */
    ai?: readonly number[];
    /** Non-events of group 1 (or give n1i instead). */
    bi?: readonly number[];
    /** Events of group 2. */
    ci?: readonly number[];
    /** Non-events of group 2 (or give n2i instead). */
    di?: readonly number[];
    /** The sizes of group 1 (an alternative to bi). */
    n1i?: readonly number[];
    /** The sizes of group 2 (an alternative to di). */
    n2i?: readonly number[];
    /** The amount added to the cells: one value (the study estimates only) or two (the estimates, then the method). Default 1/2. */
    add?: number | readonly number[];
    /** When `add` is added, one value or two as `add`. Default "only0". */
    to?: RmaCorrectionTo | readonly RmaCorrectionTo[];
    /** Drop the tables with no events (or only events) in both groups, one value or two as `add`. Default true. */
    drop00?: boolean | readonly boolean[];
    /** Confidence level in percent (default 95); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
    /** Study labels. */
    slab?: readonly string[];
}
/** Options for {@link rmaMh}.
 * @category Meta-analysis
 */
export interface RmaMhOptions extends RmaTableOptions {
    /** The effect-size measure (default "OR"). */
    measure?: RmaMhMeasure;
    /** The events of group 1 (IRR, IRD). */
    x1i?: readonly number[];
    /** The person-times of group 1 (IRR, IRD). */
    t1i?: readonly number[];
    /** The events of group 2 (IRR, IRD). */
    x2i?: readonly number[];
    /** The person-times of group 2 (IRR, IRD). */
    t2i?: readonly number[];
    /** The continuity correction of the Cochran-Mantel-Haenszel test (OR) and of the Mantel-Haenszel test (IRR). Default true. */
    correct?: boolean;
}
/** Options for {@link rmaPeto}.
 * @category Meta-analysis
 */
export type RmaPetoOptions = RmaTableOptions;
/** Fit statistics of an equal-effects model (the ML column of metafor's fit.stats).
 * @category Meta-analysis
 */
export interface RmaFitStats {
    /** The log-likelihood. */
    ll: number;
    /** The deviance (the heterogeneity statistic Q). */
    dev: number;
    /** Akaike's information criterion. */
    AIC: number;
    /** The Bayesian information criterion. */
    BIC: number;
    /** The small-sample corrected AIC. */
    AICc: number;
}
/** Result of {@link rmaMh} and {@link rmaPeto}.
 * @category Meta-analysis
 */
export interface RmaMhResult extends DataUsageResult {
    /** The method that produced the fit. */
    model: "rma.mh" | "rma.peto";
    /** The effect-size measure. */
    measure: RmaMhMeasure | "PETO";
    /** The pooled estimate (log scale for OR, RR, IRR and PETO). */
    beta: number;
    /** The standard error of the pooled estimate. */
    se: number;
    /** The z statistic of the pooled estimate. */
    zval: number;
    /** The two-sided p-value of the pooled estimate. */
    pval: number;
    /** The lower bound of the confidence interval of the pooled estimate. */
    "ci.lb": number;
    /** The upper bound of the confidence interval of the pooled estimate. */
    "ci.ub": number;
    /** The test of heterogeneity: Cochran's Q about the pooled estimate (Peto: about the sums of O - E). */
    QE: number;
    /** The p-value of the heterogeneity test. */
    QEp: number;
    /** The I^2 statistic in percent. */
    I2: number;
    /** The H^2 statistic (QE divided by its degrees of freedom). */
    H2: number;
    /** Cochran-Mantel-Haenszel (OR, with the continuity correction when `correct`) or Mantel-Haenszel (IRR) test. */
    MH: number;
    /** The p-value of the MH test. */
    MHp: number;
    /** Tarone's test of heterogeneity (OR). */
    TA: number;
    /** The p-value of Tarone's test. */
    TAp: number;
    /** The Breslow-Day statistic (OR). */
    BD: number;
    /** The p-value of the Breslow-Day test. */
    BDp: number;
    /** Cochran's statistic (OR: the CMH statistic with the variances' N^3 denominator). */
    CO: number;
    /** The p-value of Cochran's statistic. */
    COp: number;
    /** Number of tables used by the method. */
    k: number;
    /** The number of finite study estimates. */
    "k.yi": number;
    /** The number of tables given. */
    "k.all": number;
    /** The finite study estimates (of the tables kept). */
    yi: number[];
    /** The variances of the finite study estimates. */
    vi: number[];
    /** The study estimates of all the tables (NaN where not finite). */
    "yi.f": number[];
    /** The variances of the study estimates of all the tables (NaN where not finite). */
    "vi.f": number[];
    /** The study labels. */
    slab: string[];
    /** The fit statistics of the equal-effects model. */
    "fit.stats": RmaFitStats;
    /** The confidence level in percent. */
    level: number;
    /** The amounts added to the cells (for the study estimates, then the method). */
    add: number[];
    /** When `add` was added (for the study estimates, then the method). */
    to: RmaCorrectionTo[];
    /** Whether tables with no events (or only events) in both groups were dropped (for the study estimates, then the method). */
    drop00: boolean[];
    /** Whether the continuity correction of the MH test was used. */
    correct: boolean;
    /** The warnings of the call. */
    warnings: string[];
    /** The 2 × 2 tables and options as given (for `labbePlotData` and `baujatPlotData`). R has no such element. */
    mhTables?: RmaTables;
}
/**
 * Equal-effects meta-analysis by the Mantel-Haenszel method, for odds ratios, risk ratios and risk differences from
 * 2x2 tables, and for incidence rate ratios and differences from event counts and person-times. Equivalent to
 * `metafor::rma.mh()` in R. The variances are those of Robins, Breslow and Greenland (OR), Greenland and Robins (RR,
 * IRR, IRD) and Sato, Greenland and Robins (RD); with OR the Cochran-Mantel-Haenszel test and Tarone's test of
 * heterogeneity, with IRR the Mantel-Haenszel test for person-time data.
 *
 * @param options The tables (or counts and person-times), the measure, the continuity corrections and the level.
 * @returns The pooled estimate (on the log scale for ratios), its test and interval, Q, I², H² and the tests.
 * @example
 * ```ts
 * const f = rmaMh({ measure: "OR", ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * Math.exp(f.beta); // the pooled odds ratio
 * ```
 * @category Meta-analysis
 */
export declare function rmaMh(options: RmaMhOptions): RmaMhResult;
/**
 * Equal-effects meta-analysis of odds ratios by Peto's method (the sums of observed minus expected events and of
 * their hypergeometric variances). Equivalent to `metafor::rma.peto()` in R.
 *
 * @param options The 2x2 tables, the continuity corrections and the level.
 * @returns The pooled log odds ratio, its test and interval, and the test of heterogeneity.
 * @example
 * ```ts
 * const f = rmaPeto({ ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * Math.exp(f.beta); // Peto's pooled odds ratio
 * ```
 * @category Meta-analysis
 */
export declare function rmaPeto(options: RmaPetoOptions): RmaMhResult;
/** The estimates after leaving out each study in turn ({@link leave1outRmaMh}) or after adding the studies one by one
 * ({@link cumulRmaMh}): one entry per study in each array.
 * @category Meta-analysis
 */
export interface RmaMhStepsResult extends DataUsageResult {
    /** The labels of the steps: the left-out study ("-1", "-2", ...: the study label with a minus sign) or the study added. */
    slab: string[];
    /** The number of studies in each step (cumulative: 1, 2, ...; empty for leave-one-out). */
    k?: number[];
    /** The pooled estimate of each step (log scale for OR, RR, IRR and PETO; NaN where the fit has none). */
    estimate: number[];
    /** The standard errors. */
    se: number[];
    /** The z statistics. */
    zval: number[];
    /** The p-values. */
    pval: number[];
    /** The lower bounds of the confidence intervals. */
    "ci.lb": number[];
    /** The upper bounds of the confidence intervals. */
    "ci.ub": number[];
    /** The heterogeneity statistic Q of each step. */
    Q: number[];
    /** The p-values of Q. */
    Qp: number[];
    /** The I^2 of each step in percent. */
    I2: number[];
    /** The H^2 of each step. */
    H2: number[];
    /** The study indices (0-based) the steps used, in the order of the steps. */
    order?: number[];
}
/** Options of {@link cumulRmaMh}.
 * @category Meta-analysis
 */
export interface CumulRmaMhOptions {
    /**
     * The order the studies are added in, as metafor's `order`: a key for each study (the year of publication, say) by
     * which the studies are sorted, ascending, ties in the order given (not the indices of the studies). A study whose
     * key is missing (NaN or null) is left out, as in metafor (`dataUsage` records it). Default: as given.
     */
    order?: readonly number[];
}
/**
 * Leave-one-out analysis of an rma.mh or rma.peto fit. Equivalent to `metafor::leave1out()` in R. The fit is repeated with each study left
 * out in turn, with the same corrections, level and drop00 as the fit. Apply `Math.exp` to the estimate and the limits
 * for the ratio measures (the `transf` argument is not offered).
 *
 * @param fit A result of {@link rmaMh} or {@link rmaPeto}.
 * @returns The estimate, its test and interval, Q, its p-value, I^2 and H^2 with each study left out; the labels are the
 * study labels with a minus sign.
 * @example
 * ```ts
 * const f = rmaMh({ measure: "OR", ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * leave1outRmaMh(f).estimate; // the pooled log odds ratio without study 1, 2 and 3
 * ```
 * @category Meta-analysis
 */
export declare function leave1outRmaMh(fit: RmaMhResult): RmaMhStepsResult;
/**
 * Cumulative meta-analysis of an rma.mh or rma.peto fit. Equivalent to `metafor::cumul()` in R. The fit is repeated with the first 1, 2, ...
 * studies, with the same corrections, level and drop00 as the fit. Apply `Math.exp` to the estimate and the limits for the
 * ratio measures (the `transf` argument is not offered).
 *
 * @param fit A result of {@link rmaMh} or {@link rmaPeto}.
 * @param options The sort keys of the studies (`order`), as metafor's.
 * @returns The number of studies, the estimate, its test and interval, Q, its p-value, I^2 and H^2 of each step; the
 * labels are those of the studies in the order added.
 * @example
 * ```ts
 * const f = rmaPeto({ ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * cumulRmaMh(f, { order: [1999, 1995, 2003] }).estimate; // the studies added in the order of their years
 * ```
 * @category Meta-analysis
 */
export declare function cumulRmaMh(fit: RmaMhResult, options?: CumulRmaMhOptions): RmaMhStepsResult;
