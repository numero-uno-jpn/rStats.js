/** The tables of a fit as given (for the plot data: labbePlotData, baujatPlotData). @internal */
export interface RmaTables {
    a: number[];
    b: number[];
    c: number[];
    d: number[];
    options: RmaMhOptions;
    measure: RmaMhMeasure | "PETO";
}
/** The tables behind an rma.mh or rma.peto fit. @internal */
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
    /** The 2x2 tables: events and non-events of group 1 (ai, bi) and group 2 (ci, di); or ai, ci with n1i, n2i. */
    ai?: readonly number[];
    bi?: readonly number[];
    ci?: readonly number[];
    di?: readonly number[];
    n1i?: readonly number[];
    n2i?: readonly number[];
    /** The amount added to the cells: one value (the study estimates only) or two (the estimates, then the method). Default 1/2. */
    add?: number | readonly number[];
    /** When `add` is added, one value or two as `add`. Default "only0". */
    to?: RmaCorrectionTo | readonly RmaCorrectionTo[];
    /** Drop the tables with no events (or only events) in both groups, one value or two as `add`. Default true. */
    drop00?: boolean | readonly boolean[];
    /** Confidence level in percent (default 95). */
    level?: number;
    /** Study labels. */
    slab?: readonly string[];
}
/** Options for {@link rmaMh}.
 * @category Meta-analysis
 */
export interface RmaMhOptions extends RmaTableOptions {
    measure?: RmaMhMeasure;
    /** Events and person-times of the two groups (IRR, IRD). */
    x1i?: readonly number[];
    t1i?: readonly number[];
    x2i?: readonly number[];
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
    ll: number;
    dev: number;
    AIC: number;
    BIC: number;
    AICc: number;
}
/** Result of {@link rmaMh} and {@link rmaPeto}.
 * @category Meta-analysis
 */
export interface RmaMhResult {
    model: "rma.mh" | "rma.peto";
    measure: RmaMhMeasure | "PETO";
    /** The pooled estimate (log scale for OR, RR, IRR and PETO), its standard error, z, p and interval. */
    beta: number;
    se: number;
    zval: number;
    pval: number;
    "ci.lb": number;
    "ci.ub": number;
    /** The test of heterogeneity: Cochran's Q about the pooled estimate (Peto: about the sums of O - E). */
    QE: number;
    QEp: number;
    I2: number;
    H2: number;
    /** Cochran-Mantel-Haenszel (OR, with the continuity correction when `correct`) or Mantel-Haenszel (IRR) test. */
    MH: number;
    MHp: number;
    /** Tarone's test of heterogeneity and the Breslow-Day statistic (OR). */
    TA: number;
    TAp: number;
    BD: number;
    BDp: number;
    /** Cochran's statistic (OR: the CMH statistic with the variances' N^3 denominator). */
    CO: number;
    COp: number;
    /** Number of tables used by the method, and of finite study estimates. */
    k: number;
    "k.yi": number;
    "k.all": number;
    /** The finite study estimates and variances (of the tables kept), and all of them (NaN where not finite). */
    yi: number[];
    vi: number[];
    "yi.f": number[];
    "vi.f": number[];
    slab: string[];
    "fit.stats": RmaFitStats;
    level: number;
    add: number[];
    to: RmaCorrectionTo[];
    drop00: boolean[];
    correct: boolean;
    warnings: string[];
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
 * const f = rmaMh({ measure: "OR", ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * Math.exp(f.beta); // the pooled odds ratio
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
 * const f = rmaPeto({ ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * Math.exp(f.beta); // Peto's pooled odds ratio
 * @category Meta-analysis
 */
export declare function rmaPeto(options: RmaPetoOptions): RmaMhResult;
