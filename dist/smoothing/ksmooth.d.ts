/**
 * Options for {@link ksmooth}.
 *
 * @category Smoothing
 */
export interface KsmoothOptions {
    /** `"box"` (default) or `"normal"`. */
    kernel?: "box" | "normal";
    /** The bandwidth: the kernels' quartiles are at +-0.25 bandwidth. Default `0.5`. */
    bandwidth?: number;
    /** The range of the evaluation points. Default: the range of `x`. */
    rangeX?: readonly [number, number];
    /** The number of evaluation points, evenly spaced over `rangeX` (a fraction rounded up, as R; negative: an error). Default max(100, n). */
    nPoints?: number;
    /** The evaluation points (sorted; missing ones left out, infinite ones give NaN); `nPoints` and `rangeX` are then ignored. */
    xPoints?: readonly number[];
}
/**
 * Nadaraya-Watson kernel regression at a grid of points. Equivalent to R's `ksmooth()`. The box kernel weighs the
 * observations within 0.5 bandwidth equally; the normal kernel has standard deviation 0.3706506 bandwidth and is cut
 * off at 4 standard deviations. NaN where no observation has weight. A missing y makes the values NaN at the points
 * whose window holds its x, as R's; a pair with a missing x is left out (R counts its y at the upper evaluation
 * points: D1429; 1.47.0).
 *
 * @example
 * ```ts
 * ksmooth([1, 2, 4, 7, 8, 11], [3, 1, 4, 1, 5, 9], { kernel: "normal", bandwidth: 3, nPoints: 3 });
 * // { x: [1, 6, 11], y: [2.2274, 2.3031, 8.8857] }
 * ```
 *
 * @throws RangeError when x and y differ in length (R reads beyond y), or for a decreasing `rangeX`.
 * @category Smoothing
 * @param x Predictor values of the observations to smooth.
 * @param y Response values corresponding to `x`.
 * @param options Kernel type, bandwidth, and evaluation-grid settings.
 */
export declare function ksmooth(x: readonly number[], y: readonly number[], options?: KsmoothOptions): {
    /** The evaluation points: `xPoints`, or `nPoints` evenly spaced points. */
    x: number[];
    /** The smoothed values at them (NaN where no observation has weight). */
    y: number[];
};
/**
 * Result of {@link isoreg}.
 *
 * @category Smoothing
 */
export interface IsoregResult {
    /** The x values (1, ..., n when only y was given). */
    x: number[];
    /** The y values, in the given order. */
    y: number[];
    /** The fitted values in the order of increasing x. */
    yf: number[];
    /** The cumulative sums of y in the order of increasing x, with a leading 0 (n + 1 values). */
    yc: number[];
    /** The 1-based positions (in the order of increasing x) where a block of equal fitted values ends. */
    iKnots: number[];
    /** Whether x was already strictly increasing. */
    isOrd: boolean;
    /** The 1-based order of x (tied x by decreasing y, as R), when x was not strictly increasing. */
    ord?: number[];
    /** The fitted values in the given order (R's `fitted()`). */
    fitted: number[];
}
/**
 * Isotonic (monotonically increasing) least-squares regression by the pool-adjacent-violators algorithm. Equivalent to
 * R's `isoreg()`. With one argument, x is 1, ..., n. Tied x values get one fitted value (as R).
 *
 * @example
 * ```ts
 * isoreg([1, 0, 4, 3, 3, 5, 4, 2, 0]).yf; // [0.5, 0.5, 3, 3, 3, 3, 3, 3, 3]
 * ```
 *
 * @throws RangeError for missing values, an infinite sum of y, or lengths that differ.
 * @category Smoothing
 * @param x Predictor values; when omitted, the positions 1 through n are used.
 * @param y Response values to fit with a nondecreasing sequence; omitted to use `x` as the response.
 */
export declare function isoreg(x: readonly number[], y?: readonly number[]): IsoregResult;
