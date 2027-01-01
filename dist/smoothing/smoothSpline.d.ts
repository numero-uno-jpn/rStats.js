/**
 * The number of inner knots smooth.spline uses for n unique x values (`all.knots = FALSE`). Equivalent to R's
 * `.nknots.smspl()`. n for n < 50, then growing like a power of n through 100 knots at n = 200, 140 at 800 and 200 at
 * 3200, and 200 + (n - 3200)^0.2 beyond.
 *
 * @example
 * ```ts
 * [nknotsSmspl(49), nknotsSmspl(50), nknotsSmspl(200), nknotsSmspl(10000)]; // [49, 49, 99, 205]
 * ```
 *
 * @category Smoothing
 * @param n Number of unique predictor values.
 */
export declare function nknotsSmspl(n: number): number;
/**
 * The control of the search for spar ({@link SmoothSplineOptions}).
 *
 * @category Smoothing
 */
export interface SmoothSplineControl {
    /** The lower end of the search. Default `-1.5`. */
    low?: number;
    /** The upper end. Default `1.5`. */
    high?: number;
    /** The absolute tolerance. Default `1e-4`. */
    tol?: number;
    /** The relative tolerance. Default `2e-8`. */
    eps?: number;
    /** The largest number of iterations (0 or below: R's error "invalid 'control.spar'"). Default `500`. */
    maxit?: number;
}
/**
 * Options for {@link smoothSpline}.
 *
 * @category Smoothing
 */
export interface SmoothSplineOptions {
    /** Weights of the observations (non-negative, some positive). Default: equal. */
    w?: readonly number[];
    /** The target equivalent degrees of freedom (1 < df <= the number of unique x): spar is chosen to reach it. */
    df?: number;
    /** The smoothing parameter (lambda = r 256^(3 spar - 1)); not with `lambda`. */
    spar?: number;
    /** The penalty coefficient itself; not with `spar`. */
    lambda?: number;
    /** `false` (default): spar by generalised cross-validation; `true`: by ordinary (leave-one-out) cross-validation. */
    cv?: boolean;
    /** Use every unique x as a knot (default `false`: {@link nknotsSmspl} of them). */
    allKnots?: boolean;
    /** The number of inner knots (at most the number of unique x). */
    nknots?: number;
    /** Added to the degrees of freedom in GCV (not negative). Default `0`. */
    dfOffset?: number;
    /** The weight of the degrees of freedom in GCV (positive). Default `1`. */
    penalty?: number;
    /** The control of the search for spar. */
    controlSpar?: SmoothSplineControl;
    /** The width of the bins about the mean of x: the x values in one bin are one value. Default 1e-6 IQR(x). */
    tol?: number;
}
/**
 * Result of {@link smoothSpline}.
 *
 * @category Smoothing
 */
export interface SmoothSplineResult {
    /** The unique x values, sorted. */
    x: number[];
    /** The fitted values at them. */
    y: number[];
    /** Their weights (summed over the tied observations). */
    w: number[];
    /** The weighted mean of y at each unique x. */
    yin: number[];
    /** The leverages (the diagonal of the smoother matrix) at the unique x. */
    lev: number[];
    /** The equivalent degrees of freedom (the sum of the leverages). */
    df: number;
    /** The penalty coefficient. */
    lambda: number;
    /** The smoothing parameter (NaN when `lambda` was given). */
    spar: number;
    /** r in lambda = r 256^(3 spar - 1). */
    ratio: number;
    /** The criterion minimised (GCV, CV, or 3 + (df - target)^2), at `spar`. */
    crit: number;
    /** The criterion of the other kind: GCV, or the cross-validated mean squared error with `cv: true` (R's `cv.crit`). */
    cvCrit: number;
    /** The weighted residual sum of squares at the unique x (R's `pen.crit`). */
    penCrit: number;
    /** The number of iterations of the search (0 without a search). */
    iter: number;
    /** The B-spline fit: the knots (on [0, 1]), the coefficients, and the range of x they are scaled from. */
    fit: {
        /** The knots, scaled to [0, 1]. */
        knot: number[];
        /** The number of B-spline coefficients. */
        nk: number;
        /** The B-spline coefficients. */
        coef: number[];
        /** The smallest unique x, the origin of the scaling. */
        min: number;
        /** The range of the unique x, the scale of the scaling. */
        range: number;
    };
    /** The fitted values at the observations, in their order. */
    fitted: number[];
    /** The residuals y - fitted. */
    residuals: number[];
    /** R's warnings. */
    warnings: string[];
}
/**
 * A cubic smoothing spline. Equivalent to R's `smooth.spline()`. The smoothing parameter is given (`spar` or `lambda`),
 * reached from a target `df`, or chosen by generalised (default) or ordinary cross-validation. R's internal
 * approximations are reproduced so that spar, lambda and df mean what they mean in R (the penalty's 0.333 for 1/3, the
 * ratio over the diagonals 3 to nk - 3, the fit of the last point of the search). The search finds a local minimum of
 * the criterion, as R's; where the criterion has two valleys, it need not be the lower one (compare `crit` over a grid of
 * `spar`).
 *
 * @example
 * ```ts
 * const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y = [1.2, 1.9, 3.2, 3.8, 5.3, 5.9, 7.1, 8.2, 8.8, 10.1];
 * smoothSpline(x, y, { df: 4 }).df; // 4.00046 (the fit of the search's last point, as R)
 * ```
 *
 * @throws RangeError for missing or infinite values, fewer than four unique x, invalid weights, or both spar and lambda.
 * @category Smoothing
 * @param x Predictor values for the smoothing spline.
 * @param y Response values corresponding to `x`.
 * @param options Weights, smoothing parameter or target degrees of freedom, and cross-validation settings.
 */
export declare function smoothSpline(x: readonly number[], y: readonly number[], options?: SmoothSplineOptions): SmoothSplineResult;
/**
 * Options for {@link predictSmoothSpline}.
 *
 * @category Smoothing
 */
export interface PredictSmoothSplineOptions {
    /** The derivative: 0 (default), 1, 2 or 3 (and higher, which are 0). */
    deriv?: number;
}
/**
 * Values (or derivatives) of a smoothing spline at new x. Equivalent to R's `predict.smooth.spline()`. Beyond the range
 * of the data the spline continues as a straight line (the boundary value and slope; the second and third derivatives
 * 0 there). NaN for a missing x.
 *
 * @example
 * ```ts
 * const fit = smoothSpline([1, 2, 3, 4, 5, 6, 7, 8], [1, 3, 2, 5, 4, 6, 7, 6], { df: 4 });
 * predictSmoothSpline(fit, [0, 4.5, 9]); // [0.19120, 4.45571, 6.42380]
 * ```
 *
 * @throws RangeError for a negative or non-integer `deriv`.
 * @category Smoothing
 * @param fit Smoothing-spline fit to evaluate.
 * @param x Predictor values at which to evaluate the spline.
 * @param options Derivative order to evaluate; defaults to the spline itself.
 */
export declare function predictSmoothSpline(fit: SmoothSplineResult, x: readonly number[], options?: PredictSmoothSplineOptions): number[];
