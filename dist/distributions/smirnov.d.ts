import { type SmirnovAlternative } from "../htest/core/smirnov.js";
/**
 * Options for {@link psmirnov}.
 *
 * @category Distributions
 */
export interface PsmirnovOptions {
    /** The pooled data of both samples (length m + n): the distribution given them, with ties. Default: no ties. */
    z?: readonly number[];
    /** `"two.sided"` (default): max |F_x - F_y|; `"greater"`: max (F_x - F_y); `"less"`: max (F_y - F_x). */
    alternative?: SmirnovAlternative;
    /** The exact distribution (default `true`) or the limiting one. */
    exact?: boolean;
    /**
     * Compute the probabilities by Monte Carlo simulation (R's `simulate`): the share of `B` random statistics (as
     * {@link rsmirnov} draws them, from the current seed) below `q`. Default `false`. It takes precedence over `exact`.
     */
    simulate?: boolean;
    /** The number of simulated statistics with `simulate`. Default `2000`. */
    B?: number;
    /** `true` (default): P(D < q); `false`: P(D >= q). */
    lowerTail?: boolean;
    /** Return log probabilities. Default `false`. */
    logP?: boolean;
}
/**
 * The distribution function of the two-sample Smirnov statistic for samples of sizes m and n: P(D < q) (or P(D >= q)
 * with `lowerTail: false`). Equivalent to R's `psmirnov()`. Exact by default (lattice paths), given the pooled data `z`
 * when there are ties; each tail is summed from its own terms, so small probabilities keep their accuracy.
 *
 * @param q Observed two-sample Smirnov statistic, as a scalar or vector of values.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link PsmirnovOptions}; `z` supplies pooled observations when ties are present.
 *
 * @example
 * ```ts
 * psmirnov(0.5, [5, 7]); // P(D < 0.5) = 0.67172
 * psmirnov(0.75, [5, 7], { lowerTail: false }); // 0.030303
 * ```
 *
 * @category Distributions
 */
export declare function psmirnov(q: number, sizes: readonly number[], options?: PsmirnovOptions): number;
/**
 * Vector form: evaluate the distribution function at each observed two-sample Smirnov statistic.
 *
 * @param q Observed two-sample Smirnov statistics.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link PsmirnovOptions}; `z` supplies pooled observations when ties are present.
 */
/**
 * Vector form: evaluate the distribution function at each observed two-sample Smirnov statistic.
 *
 * @param q Observed two-sample Smirnov statistics.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link PsmirnovOptions}; `z` supplies pooled observations when ties are present.
 */
export declare function psmirnov(q: readonly number[], sizes: readonly number[], options?: PsmirnovOptions): number[];
/**
 * Options for {@link qsmirnov}.
 *
 * @category Distributions
 */
export interface QsmirnovOptions {
    /** The pooled data of both samples (length m + n), as in {@link psmirnov}. */
    z?: readonly number[];
    /** The statistic, as in {@link psmirnov}. */
    alternative?: SmirnovAlternative;
    /** The exact distribution (default `true`) or the limiting one (`false`), as in {@link psmirnov}. */
    exact?: boolean;
    /** Use the Monte Carlo simulated distribution of {@link psmirnov} (one simulation for all `p`). Default `false`. */
    simulate?: boolean;
    /** The number of simulated statistics with `simulate`. Default `2000`. */
    B?: number;
}
/**
 * The quantile function of the exact two-sample Smirnov statistic, the inverse of {@link psmirnov}'s lower tail as R
 * defines it: the smallest value q of the support with P(D < q) >= p. Equivalent to R's `qsmirnov()`. Exact. At p = 1
 * the largest value of the support, and at p = 0 the smallest (R: Inf at 1, and -1 for a one-sided statistic at 0).
 *
 * @param p Cumulative probability, as a scalar or vector of values.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link QsmirnovOptions}; `z` supplies pooled observations when ties are present.
 *
 * @example
 * ```ts
 * qsmirnov([0.05, 0.5, 0.95], [5, 7]); // [0.28571, 0.45714, 0.8]
 * ```
 *
 * A probability outside [0, 1] gives NaN, as R.
 *
 * @category Distributions
 */
export declare function qsmirnov(p: number, sizes: readonly number[], options?: QsmirnovOptions): number;
/**
 * Vector form: return the quantile for each cumulative probability.
 *
 * @param p Cumulative probabilities.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link QsmirnovOptions}; `z` supplies pooled observations when ties are present.
 */
/**
 * Vector form: return the quantile for each cumulative probability.
 *
 * @param p Cumulative probabilities.
 * @param sizes The two sample sizes, in the order m and n.
 * @param options See {@link QsmirnovOptions}; `z` supplies pooled observations when ties are present.
 */
export declare function qsmirnov(p: readonly number[], sizes: readonly number[], options?: QsmirnovOptions): number[];
/**
 * Options for {@link rsmirnov}.
 *
 * @category Random numbers
 */
export interface RsmirnovOptions {
    /** The pooled data of both samples (length m + n), as in {@link psmirnov}. */
    z?: readonly number[];
    /** The statistic, as in {@link psmirnov}. */
    alternative?: SmirnovAlternative;
}
/**
 * Random values of the two-sample Smirnov statistic under the null hypothesis (given the pooled data `z` with ties).
 * Equivalent to R's `rsmirnov()`. The same draws as R after `setSeed`: each is a random 2 x G table with row sums
 * (m, n) and column sums the numbers of each distinct value (R's `r2dtable`, Patefield's algorithm), the first row the
 * first sample's counts (for `"less"`, the second row of the table with the rows swapped), found from R's output
 * (experiments/core129-log.md, section 6).
 *
 * @example
 * ```ts
 * setSeed(1);
 * rsmirnov(3, [5, 7]); // [0.65714, 0.42857, 0.31429]
 * ```
 *
 * @param n Number of random statistics to generate.
 * @param sizes Sample sizes of the groups in the two-sample Smirnov statistic.
 * @param options See {@link RsmirnovOptions}; controls the sampling method and related settings.
 * @category Random numbers
 */
export declare function rsmirnov(n: number, sizes: readonly number[], options?: RsmirnovOptions): number[];
