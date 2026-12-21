/**
 * Smooths the ends of a running-median smooth by medians of decreasing odd windows and Tukey's end-point rule.
 * Equivalent to R's `smoothEnds()`. `y` is the vector whose ends are replaced (the interior is kept); positions 2 to
 * k2 get the medians of the symmetric windows of `y` that fit (3, 5, ..., k), then the first and last values Tukey's
 * rule on the smoothed neighbours. Missing values are left out of the medians.
 *
 * @example
 * ```ts
 * smoothEnds([1, 9, 2, 8, 3, 7, 4], 5); // [2, 2, 2, 8, 3, 4, 4]
 * ```
 *
 * @throws RangeError for a k that is not odd and positive.
 * @category Smoothing
 * @param y Running-median-smoothed sequence whose end values are to be replaced.
 * @param k Largest odd window used for smoothing the ends.
 */
export declare function smoothEnds(y: readonly number[], k?: number): number[];
/**
 * Options for {@link runmed}.
 *
 * @category Smoothing
 */
export interface RunmedOptions {
    /** How the k2 values at each end are smoothed: `"median"` (default, smoothEnds), `"keep"` or `"constant"`. */
    endrule?: "median" | "keep" | "constant";
    /**
     * Missing values (NaN): `"+Big_alternate"` (default) or `"-Big_alternate"` (replaced by +B, -B, ... for the interior),
     * `"na.omit"` (the values present are smoothed) or `"fail"` (an error).
     */
    naAction?: "+Big_alternate" | "-Big_alternate" | "na.omit" | "fail";
}
/**
 * Result of {@link runmed}.
 *
 * @category Smoothing
 */
export interface RunmedResult {
    /** The running medians. */
    y: number[];
    /** The (odd) window used. */
    k: number;
    /** R's warnings (an even k, or k larger than n). */
    warnings: string[];
}
/**
 * Running medians of odd span k, with Tukey's end rules. Equivalent to R's `runmed()`. Both of R's algorithms give the
 * same values. An even k is made odd (k + 1) and a k larger than n the largest odd k <= n, with R's warnings.
 *
 * @example
 * ```ts
 * runmed([1, 9, 2, 8, 3, 7, 4], 3).y; // [1, 2, 8, 3, 7, 4, 4]
 * ```
 *
 * @throws RangeError for a negative k, or a missing value with `naAction: "fail"`.
 * @category Smoothing
 * @param x Numeric sequence to smooth with running medians.
 * @param k Span of the running-median window; an even value is increased to the next odd value.
 * @param options End-rule and missing-value handling settings.
 */
export declare function runmed(x: readonly number[], k: number, options?: RunmedOptions): RunmedResult;
