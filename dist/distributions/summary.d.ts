/**
 * Result of {@link distSummary}.
 *
 * @category Distributions
 */
export interface DistSummary {
    /** Mean (NaN when it does not exist, `Infinity` when it is infinite). */
    mean: number;
    /** Variance (NaN when it does not exist, `Infinity` when it is infinite). */
    variance: number;
    /** Standard deviation, the square root of the variance. */
    sd: number;
    /** Median: the q function at 0.5 (for discrete distributions the smallest x with F(x) >= 0.5). */
    median: number;
    /** Mode: the maximum of the density (NaN when it is not unique; the larger of two adjacent modes). */
    mode: number;
    /** Skewness, E[(X - mean)^3] / sd^3. */
    skewness: number;
    /** Excess kurtosis (0 for the normal distribution). */
    kurtosis: number;
}
/**
 * Distributions known to {@link distSummary} (the names of their d/p/q/r functions).
 *
 * @category Distributions
 */
export type DistName = "norm" | "lnorm" | "unif" | "exp" | "gamma" | "chisq" | "beta" | "t" | "f" | "cauchy" | "weibull" | "logis" | "binom" | "pois" | "geom" | "nbinom" | "hyper" | "invgamma" | "kumar" | "pareto" | "triang" | "laplace" | "arcsine";
/**
 * Mean, variance, standard deviation, median, mode, skewness and excess kurtosis of a distribution, given by the
 * name of its d/p/q/r functions and their parameters (with the same names and defaults; `gamma` takes `rate` or
 * `scale`, `nbinom` takes `prob` or `mu`). Invalid parameters give NaN throughout. The distributions are the central
 * ones: `ncp` of `chisq`, `beta`, `t` and `f` is not taken (an unknown key, a RangeError).
 * Not an R function. R has no function for these summaries; the R references are closed forms checked against
 * numerical moments.
 *
 * @example
 * ```ts
 * distSummary("gamma", { shape: 2.5, rate: 2 }); // { mean: 1.25, variance: 0.625, ..., mode: 0.75, kurtosis: 2.4 }
 * distSummary("binom", { size: 9, prob: 0.5 }).mode; // 5 (4 and 5 are equally likely: the larger)
 * ```
 *
 * @param distribution Distribution name from the supported distribution catalog.
 * @param params Named numeric parameters for the selected distribution; omitted parameters use that distribution's defaults.
 * @category Distributions
 */
export declare function distSummary(distribution: DistName, params?: Record<string, number | undefined>): DistSummary;
