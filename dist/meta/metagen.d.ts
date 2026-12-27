import { genqInterval, pWeightedChisq } from "./genq.js";
import type { MetaRefitInputs } from "../internal/metaRefit.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
export { genqInterval, pWeightedChisq };
/**
 * The between-study variance estimators of meta (`method.tau`).
 *
 * @category Meta-analysis
 */
export type MetaTauMethod = "REML" | "DL" | "PM" | "ML" | "SJ" | "HE" | "EB" | "HS";
/**
 * Options shared by the meta functions.
 *
 * @category Meta-analysis
 */
export interface MetaCommonOptions {
    /** Optional study labels, one non-empty string per input study. Duplicate labels are allowed. */
    studlab?: readonly string[];
    /** The between-study variance estimator (default "REML"). */
    methodTau?: MetaTauMethod;
    /** "classic" (normal, default) or "HK" (Hartung-Knapp, t on k - 1). */
    methodRandomCi?: "classic" | "HK";
    /** The tau2 interval: "QP" (Q-profile), "J" (Jackson) or "BJ" (Biggerstaff-Jackson); default "J" for DL, else "QP". */
    methodTauCi?: "QP" | "J" | "BJ";
    /** Confidence level of the study intervals (default 0.95). As in meta, it does not change the pooled intervals. */
    level?: number;
    /** Confidence level of the pooled intervals (default 0.95, whatever `level` is: meta's level.ma). */
    levelMa?: number;
    /** Level of the prediction interval (default 0.95, whatever `level` is: meta's level.predict). */
    levelPredict?: number;
    /**
     * Level of the intervals of the heterogeneity statistics, tau2, tau, H and I2 (default 0.95, whatever `level` is:
     * meta's level.hetstat; before 1.27.0 they followed `level`).
     */
    levelHetstat?: number;
}
/**
 * Options of {@link metagen}, extending the common meta-analysis settings with a summary measure for display and
 * back-transformation.
 *
 * @category Meta-analysis
 */
export interface MetagenOptions extends MetaCommonOptions {
    /**
     * The summary measure used for display and back-transformation (e.g. "OR"). It does not change the study estimates
     * or the meta-analysis calculations.
     */
    sm?: string;
}
/**
 * The result of {@link metagen} (R's element names).
 *
 * @category Meta-analysis
 */
export interface MetaResult extends DataUsageResult {
    /** Study labels in the same order as TE and seTE; omitted when not supplied. */
    studlab?: string[];
    /** The study effect estimates, as given. */
    TE: number[];
    /** The study standard errors, as given. */
    seTE: number[];
    /** The number of studies. */
    k: number;
    /** The common-effect pooled estimate (inverse variance). */
    "TE.common": number;
    /** The standard error of the common-effect estimate. */
    "seTE.common": number;
    /** The lower bound of the common-effect interval (at `levelMa`). */
    "lower.common": number;
    /** The upper bound of the common-effect interval (at `levelMa`). */
    "upper.common": number;
    /**
     * The z statistic of the common effect, (estimate - null) / standard error with the null 0 (metaprop, metamean and
     * metarate: their `nullEffect`, NaN by default, so NaN).
     */
    "statistic.common": number;
    /** The two-sided p-value of the common effect (NaN where the statistic is). */
    "pval.common": number;
    /** The random-effects pooled estimate. */
    "TE.random": number;
    /** The standard error of the random-effects estimate (the Hartung-Knapp one with `methodRandomCi` "HK"). */
    "seTE.random": number;
    /** The lower bound of the random-effects interval (at `levelMa`). */
    "lower.random": number;
    /** The upper bound of the random-effects interval (at `levelMa`). */
    "upper.random": number;
    /** The test statistic of the random effect (z, or t with Hartung-Knapp), against the null as `statistic.common`. */
    "statistic.random": number;
    /** The two-sided p-value of the random effect (normal, or t with Hartung-Knapp; NaN where the statistic is). */
    "pval.random": number;
    /** Degrees of freedom of the random interval (k - 1 with Hartung-Knapp, else null). */
    "df.random": number | null;
    /**
     * The standard error of the prediction interval, sqrt(tau2 + seTE.random^2) with the classic standard error (NaN
     * with one study, R's NA; before 1.34.0 a number).
     */
    "seTE.predict": number;
    /** The lower bound of the prediction interval (at `levelPredict`). */
    "lower.predict": number;
    /** The upper bound of the prediction interval (at `levelPredict`). */
    "upper.predict": number;
    /** Degrees of freedom of the prediction interval (k - 1; NaN with one study, R's NA; before 1.34.0 0). */
    "df.predict": number;
    /** Cochran's Q statistic of heterogeneity. */
    Q: number;
    /** Degrees of freedom of Q (k - 1). */
    "df.Q": number;
    /** The p-value of Q (upper tail of chi-square; NaN with one study). */
    "pval.Q": number;
    /** The between-study variance (NaN with one study). */
    tau2: number;
    /** The lower bound of the tau2 interval. */
    "lower.tau2": number;
    /** The upper bound of the tau2 interval. */
    "upper.tau2": number;
    /** The between-study standard deviation, sqrt(tau2). */
    tau: number;
    /** The lower bound of the tau interval, sqrt of the tau2 bound. */
    "lower.tau": number;
    /** The upper bound of the tau interval, sqrt of the tau2 bound. */
    "upper.tau": number;
    /** Higgins and Thompson's H, at least 1 (NaN with one study). */
    H: number;
    /** The lower bound of the H interval (at `levelHetstat`). */
    "lower.H": number;
    /** The upper bound of the H interval (at `levelHetstat`). */
    "upper.H": number;
    /** Higgins and Thompson's I2 as a proportion in [0, 1] (NaN with one study). */
    I2: number;
    /** The lower bound of the I2 interval (at `levelHetstat`). */
    "lower.I2": number;
    /** The upper bound of the I2 interval (at `levelHetstat`). */
    "upper.I2": number;
    /** The common-effect weights, 1 / seTE^2. */
    "w.common": number[];
    /** The random-effects weights, 1 / (seTE^2 + tau2). */
    "w.random": number[];
    /** The tau2 estimator used. */
    methodTau: MetaTauMethod;
    /** The random-effects interval method used. */
    methodRandomCi: "classic" | "HK";
    /** The tau2 interval method used. */
    methodTauCi: "QP" | "J" | "BJ";
    /** The level of the study intervals (the option `level`), present only where it is not 0.95. */
    level?: number;
    /** The confidence level of the pooled intervals (meta's level.ma), which the refits (metainf, metacum, trimfill, metareg) use. */
    levelMa: number;
    /** The level of the prediction interval (`levelPredict`), which the refits of the fit use. */
    levelPredict: number;
    /** The level of the heterogeneity intervals (`levelHetstat`), which the refits of the fit use. */
    levelHetstat: number;
    /**
     * The value of the tests of the pooled effects under the null hypothesis, on the scale of TE (0; NaN for no test, the
     * default of metaprop, metamean and metarate), which the refits of the fit use.
     */
    nullTE: number;
    /**
     * The summary measure: the option `sm` or its default ({@link metabin}, {@link metacont}, {@link metainc}, {@link metacor},
     * {@link metamean}, {@link metarate}, {@link metaprop}); of {@link metagen} only when given. {@link metabias} and
     * {@link format} use it.
     */
    sm?: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /**
     * What `metacum` and `metainf` refit the steps of a Mantel-Haenszel or Peto fit from (the function, the tables and
     * the options; absent for the fits pooled by the inverse variance). R has no such element.
     */
    refitInputs?: MetaRefitInputs;
}
/**
 * H and I2 with Higgins and Thompson's (2002) intervals (H at least 1, as meta). Not an R function.
 *
 * @param Q Cochran's Q statistic for heterogeneity.
 * @param k Number of studies.
 * @param level Confidence level for the intervals, between 0 and 1.
 *
 * @category Meta-analysis
 */
export declare function heterogeneityIntervals(Q: number, k: number, level: number): {
    /** H, the square root of Q / (k - 1), at least 1 (NaN with one study). */
    H: number;
    /** The lower bound of the H interval (NaN with one study, and with two studies unless Q > 2). */
    lH: number;
    /** The upper bound of the H interval (NaN with one study, and with two studies unless Q > 2). */
    uH: number;
    /** I2 as a proportion, (Q - (k - 1)) / Q, at least 0 (NaN with one study). */
    I2: number;
    /** The lower bound of the I2 interval, from the H bound. */
    lI2: number;
    /** The upper bound of the I2 interval, from the H bound. */
    uI2: number;
};
/** The pooled estimates and heterogeneity of study estimates TE with standard errors seTE (inverse variance). */
/**
 * Internal: a tau2 and a Q fixed by the caller (metabin's Q about the MH estimate with DL, log 64).
 *
 * @category Meta-analysis
 */
export interface MetaCoreInternal {
    fixedTau2?: number;
    fixedQ?: number;
    nullTE?: number;
    noTauCi?: boolean;
}
/** The values of the pooling options that the meta functions take (another string or level is a RangeError) */
export declare function checkMetaChoices(options: MetaCommonOptions, fn?: string): void;
export declare function metaCore(TE: readonly number[], seTE: readonly number[], options?: MetaCommonOptions & MetaCoreInternal): MetaResult;
/**
 * Generic inverse-variance meta-analysis (meta's `metagen()`): study estimates TE with standard errors seTE; the
 * common effect, the random effect with tau2 by `methodTau` (default REML) and a classic or Hartung-Knapp interval,
 * the prediction interval (t on k - 1), Q, tau2's interval (QP, or J for DL), H and I2 with Higgins and Thompson's
 * intervals. A study with a seTE of 0 gets no weight, as in meta: its seTE is NaN (R's NA), it is left out of the
 * pooled values and of k, and R's warning "Zero values in seTE replaced by NAs." is returned in `warnings` (before
 * 1.34.0 a seTE of 0 was an error). A study with a missing TE or seTE (NaN) is left out of the pooled values and of k
 * likewise, as in meta (`dataUsage` records it as missing; before 1.47.0 an error); with every study missing the pooled
 * values are NaN and k is 0 (R's NA).
 * Equivalent to `meta::metagen()` in R.
 *
 * @throws RangeError for inputs of different lengths or none, an infinite TE, an infinite or negative seTE, or a seTE
 *   of 0 in every study that is not missing.
 * @param TE Study-level effect estimates, one per study.
 * @param seTE Standard errors corresponding to `TE`.
 * @param options See {@link MetagenOptions}.
 * @category Meta-analysis
 */
export declare function metagen(TE: readonly number[], seTE: readonly number[], options?: MetagenOptions): MetaResult;
