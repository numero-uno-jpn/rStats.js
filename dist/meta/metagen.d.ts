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
 * The result of {@link metagen} (R's element names).
 *
 * @category Meta-analysis
 */
export interface MetaResult {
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
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * P(sum_j lambda_j chi2_1 <= q) for lambda_j >= 0: Ruben's (1962) series sum_k c_k P(chi2_{r + 2k} <= q / beta) with
 * beta = 2 lmin lmax / (lmin + lmax), or Imhof's (1961) integral when the series would be long.
 * Not an R function.
 *
 * @category Meta-analysis
 */
export declare function pWeightedChisq(q0: number, lambda0: readonly number[]): number;
/**
 * The generalised Q interval for tau2 (Jackson 2013) with study weights a: Q_a = sum a (y - mu_a)^2 follows
 * sum lambda chi2_1 with lambda the eigenvalues of S^(1/2) (A - a a' / sum a) S^(1/2), S = diag(v + tau2); the bounds
 * solve P(Q_a <= q_obs) = 1 - alpha/2 and alpha/2 (0 when not reached).
 * Not an R function.
 *
 * @category Meta-analysis
 */
export declare function genqInterval(y: readonly number[], v: readonly number[], a: readonly number[], level: number): [number, number];
/**
 * H and I2 with Higgins and Thompson's (2002) intervals (H at least 1, as meta). Not an R function.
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
export declare function metaCore(TE: readonly number[], seTE: readonly number[], options?: MetaCommonOptions & MetaCoreInternal): MetaResult;
/**
 * Generic inverse-variance meta-analysis (meta's `metagen()`): study estimates TE with standard errors seTE; the
 * common effect, the random effect with tau2 by `methodTau` (default REML) and a classic or Hartung-Knapp interval,
 * the prediction interval (t on k - 1), Q, tau2's interval (QP, or J for DL), H and I2 with Higgins and Thompson's
 * intervals. A study with a seTE of 0 gets no weight, as in meta: its seTE is NaN (R's NA), it is left out of the
 * pooled values and of k, and R's warning "Zero values in seTE replaced by NAs." is returned in `warnings` (before
 * 1.34.0 a seTE of 0 was an error).
 * Equivalent to `meta::metagen()` in R.
 *
 * @throws RangeError for inputs of different lengths or none, a TE that is not finite, a seTE that is not finite or is
 *   negative, or every seTE 0.
 * @category Meta-analysis
 */
export declare function metagen(TE: readonly number[], seTE: readonly number[], options?: MetaCommonOptions): MetaResult;
