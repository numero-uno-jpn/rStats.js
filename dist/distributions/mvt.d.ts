/**
 * Options of {@link pmvt} and {@link pmvnorm}.
 *
 * @category Distributions
 */
export interface MvtOptions {
    /**
     * The correlation matrix (array of rows); give this or `sigma` (with both, `sigma` is ignored with a warning, as
     * mvtnorm; with neither, the identity in pmvnorm and pmvt and the one-dimensional identity in qmvt, as mvtnorm, and
     * an error in qmvnorm, as mvtnorm).
     */
    corr?: readonly (readonly number[])[];
    /** The covariance matrix (array of rows), standardised to a correlation with the limits divided by the SDs. */
    sigma?: readonly (readonly number[])[];
    /** Absolute error tolerance (3.5 standard errors). Default 1e-6 (1e-5 for qmvt and qmvnorm). */
    abseps?: number;
    /** Maximum number of points per shift (at least 64 are used). Default 1e6 / 12 (about 83,000). */
    maxpts?: number;
}
/**
 * The result of {@link pmvt} and {@link pmvnorm}: the probability and its estimated absolute error.
 *
 * @category Distributions
 */
export interface MvtProbability {
    /** The probability. */
    value: number;
    /** The estimated absolute error (3.5 standard errors over the random shifts). */
    error: number;
}
/** The standardised problem: limits per coordinate and the correlation */
interface Problem {
    lower: number[];
    upper: number[];
    corr: number[][];
}
/** P(a ≤ X ≤ b) for the multivariate t with ν (Infinity: the normal) degrees of freedom */
export declare function mvtProbability(p: Problem, df: number, abseps?: number, maxpts?: number): MvtProbability;
/**
 * The multivariate t probability of a rectangle, P(lower ≤ T ≤ upper) for T with `df` degrees of freedom and
 * correlation `corr` (or scale matrix `sigma`), as mvtnorm's `pmvt(lower, upper, df = df, corr = corr)` (central, no
 * `delta`). Infinite limits are allowed; a singular matrix is allowed. The result is deterministic (a randomised
 * lattice rule with fixed shifts) and has an absolute error below `abseps` (estimated); in two dimensions (a
 * correlation inside (−1, 1)) it is a one-dimensional quadrature accurate to about 1e-13 relative (a probability far
 * below 1, such as that of a very small rectangle, to about 1e-15 absolute), whatever `abseps` and `maxpts`. Equivalent to `mvtnorm::pmvt()` in R.
 *
 * @param lower The lower limits (−Infinity allowed).
 * @param upper The upper limits (Infinity allowed).
 * @param df The degrees of freedom (Infinity or 0 gives the normal, as mvtnorm).
 * @param options The matrix and the tolerance, see {@link MvtOptions}.
 * @returns The probability and the estimated error.
 *
 * @example
 * ```ts
 * pmvt([-2, -2], [2, 2], 10, { corr: [[1, 0.5], [0.5, 1]] }).value; // 0.87281
 * ```
 *
 * @category Distributions
 */
export declare function pmvt(lower: readonly number[], upper: readonly number[], df: number, options?: MvtOptions): MvtProbability;
/**
 * The multivariate normal probability of a rectangle, P(lower ≤ X ≤ upper) for X ~ N(0, Σ), as mvtnorm's
 * `pmvnorm(lower, upper, corr = corr)` or `sigma = sigma` (mean zero). See {@link pmvt}. Equivalent to `mvtnorm::pmvnorm()` in R.
 *
 * @example
 * ```ts
 * pmvnorm([-1.96, -1.96], [1.96, 1.96], { corr: [[1, 0], [0, 1]] }).value; // ≈ 0.9025
 * ```
 *
 * @param lower Lower integration bounds, one per dimension.
 * @param upper Upper integration bounds, one per dimension.
 * @param options See {@link MvtOptions}; specifies the correlation or covariance structure and numerical integration controls.
 * @category Distributions
 */
export declare function pmvnorm(lower: readonly number[], upper: readonly number[], options?: MvtOptions): MvtProbability;
/**
 * Options of {@link qmvt} and {@link qmvnorm}.
 *
 * @category Distributions
 */
export interface QmvtOptions extends MvtOptions {
    /**
     * "both.tails" (P(−c ≤ T ≤ c) = p, the default), "lower.tail" (P(T ≤ c) = p) or "upper.tail" (P(T ≥ c) = p). At p = 0
     * and 1 the ends of the support (0 or ±Infinity).
     */
    tail?: "both.tails" | "lower.tail" | "upper.tail";
}
/**
 * The equicoordinate quantile: the Illinois rule between a bracket (`bracket`, or found by doubling), on the
 * probability with a fixed number of points (that of the first evaluation reaching `abseps`), so that it is a smooth
 * deterministic function of c. With standard deviations `sd` (of a covariance), the common c is on the original
 * scale: the limits of coordinate i are ±c / sd_i on the correlation.
 */
export declare function mvtQuantile(fn: string, prob: number, df: number, corr: readonly (readonly number[])[], tail: QmvtOptions["tail"], abseps?: number, maxpts?: number, bracket?: [number, number], sd?: readonly number[]): number;
/**
 * The equicoordinate quantile of the multivariate t: the c with P(−c ≤ T ≤ c) = p (or the one-sided versions by
 * `tail`), as mvtnorm's `qmvt(p, tail, df, corr)` (df 0 or Infinity: the normal; a negative df: NaN; as mvtnorm).
 * With `sigma` instead of `corr`, c is common to the coordinates on their own scales (the limits ±c of every
 * coordinate of T with scale matrix `sigma`), as mvtnorm's
 * `qmvt(p, tail, df, sigma = )` (before 1.34.0 the standard deviations were ignored). Deterministic, see
 * {@link pmvt}; the probabilities are computed to `abseps` (default 1e-5 here, R's 1e-3), which puts c within about
 * 1e-4. Equivalent to `mvtnorm::qmvt()` in R.
 *
 * @example
 * ```ts
 * qmvt(0.95, 20, { corr: [[1, 0.5], [0.5, 1]] }); // ≈ 2.33
 * ```
 *
 * @param p Target probability for the multivariate t quantile.
 * @param df Degrees of freedom of the multivariate t distribution.
 * @param options See {@link QmvtOptions}; specifies the correlation structure and integration controls.
 * @category Distributions
 */
export declare function qmvt(p: number, df: number, options?: QmvtOptions): number;
/**
 * The equicoordinate quantile of the multivariate normal, as mvtnorm's `qmvnorm(p, tail, corr)`. See {@link qmvt}. Equivalent to `mvtnorm::qmvnorm()` in R.
 *
 * @example
 * ```ts
 * qmvnorm(0.95, { corr: [[1, 0], [0, 1]] }); // ≈ 2.236
 * ```
 *
 * @param p Target probability for the multivariate normal quantile.
 * @param options See {@link QmvtOptions}; specifies the correlation structure and integration controls.
 * @category Distributions
 */
export declare function qmvnorm(p: number, options?: QmvtOptions): number;
/**
 * P(max_i |T_i| > q) for k t variables with ν df and all correlations ρ (Dunnett's comparisons with a control when the
 * groups are of equal size: ρ = 1/2): T_i = (√ρ X + √(1 − ρ) Z_i)/s with X, Z_i standard normal and s = √(χ²_ν/ν).
 * For a given s and X the inner probability is 1 − g^k, g = P(|√ρ x + √(1 − ρ) Z| ≤ q s), formed as (1 − g)(1 + g +
 * … + g^(k−1)) with 1 − g from the two upper tails (no cancellation); X by Gauss-Legendre on [−12, 12] (wider for a
 * large q s, where the exceedance comes from x near √ρ q s), s on log s.
 */
export declare function equicorrelatedExceedance(k: number, df: number, q: number, rho?: number, panels?: [number, number]): number;
/** The q with P(max |T_i| > q) = alpha for equicorrelated t (Dunnett): the Illinois rule on the log probability */
export declare function equicorrelatedQuantile(k: number, df: number, alpha: number, rho?: number): number;
export {};
