/**
 * Options for {@link splineDesign}.
 *
 * @category Smoothing
 */
export interface SplineDesignOptions {
    /** The order of the B-splines (degree + 1). Default `4`. */
    ord?: number;
    /** The derivative at each x (recycled; 0 to ord - 1). Default `0`. */
    derivs?: number | readonly number[];
    /** Allow x outside the inner knots (the partial B-splines; zero outside all knots). Default `false`. */
    outerOk?: boolean;
}
/**
 * The design matrix of the B-splines of order ord on the knots at x (one row per x, one column per B-spline), or of
 * their derivatives. Equivalent to `splines::splineDesign()` in R. Dense only (R's sparse form is left out).
 *
 * @example
 * ```ts
 * splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9], [4, 5]); // [[0.16667, 0.66667, 0.16667, 0, 0], [0, 0.16667, 0.66667, 0.16667, 0]]
 * ```
 *
 * @throws RangeError for missing values, too few knots, knots all equal (no interval: the B-splines are not defined;
 *   R returns a row), an invalid ord or derivs, or x outside the inner knots without outerOk.
 * @param knots Non-decreasing knot sequence defining the B-spline basis.
 * @param x Evaluation points for the basis functions.
 * @param options See {@link SplineDesignOptions}; controls spline order, derivatives, and boundary behavior.
 * @category Smoothing
 */
export declare function splineDesign(knots: readonly number[], x: readonly number[], options?: SplineDesignOptions): number[][];
/**
 * Options for {@link bs} and {@link ns}.
 *
 * @category Smoothing
 */
export interface SplineBasisOptions {
    /** The number of columns (chooses the interior knots at quantiles of x; ignored when `knots` is given). */
    df?: number;
    /** The interior knots. */
    knots?: readonly number[];
    /** bs only: the degree of the piecewise polynomial (truncated to an integer, as R). Default `3`. */
    degree?: number;
    /** Include the first B-spline (an intercept column). Default `false`. */
    intercept?: boolean;
    /** The boundary knots. Default: the range of the non-missing x. */
    boundaryKnots?: readonly [number, number] | readonly number[];
    /** bs only: warn when x is outside the boundary knots. Default `true`. */
    warnOutside?: boolean;
}
/**
 * A B-spline (bs) or natural cubic spline (ns) basis: the matrix and the knots that define it.
 *
 * @category Smoothing
 */
export interface SplineBasis {
    /** "bs" or "ns". */
    kind: "bs" | "ns";
    /** The basis: one row per x (NaN for a missing x), one column per basis function. */
    basis: number[][];
    /** The interior knots. */
    knots: number[];
    /** The boundary knots. */
    boundaryKnots: [number, number];
    /** The degree (3 for ns). */
    degree: number;
    /** Whether the intercept column is included. */
    intercept: boolean;
    /** R's warnings. */
    warnings: string[];
}
/**
 * The B-spline basis of a piecewise polynomial of the given degree. Equivalent to `splines::bs()` in R.
 *
 * @example
 * ```ts
 * bs([1, 2, 3, 4, 5], { df: 4 }).knots; // [3]
 * ```
 *
 * @throws RangeError for a degree below 1 or no non-missing x.
 * @param x Numeric predictor values.
 * @param options See {@link SplineBasisOptions}; controls degree, degrees of freedom, knots, and boundary knots.
 * @category Smoothing
 */
export declare function bs(x: readonly number[], options?: SplineBasisOptions): SplineBasis;
/**
 * The basis of a natural cubic spline (linear beyond the boundary knots). Equivalent to `splines::ns()` in R. Unlike R,
 * interior knots outside the boundary knots are a clear error (R: "NA/NaN/Inf in foreign function call").
 *
 * @example
 * ```ts
 * ns([1, 2, 3, 4, 5], { df: 2 }).knots; // [3]
 * ```
 *
 * @throws RangeError for no non-missing x, all interior knots on a boundary knot, or knots outside the boundary.
 * @param x Numeric predictor values.
 * @param options See {@link SplineBasisOptions}; controls degrees of freedom, knots, and boundary knots for the natural spline.
 * @category Smoothing
 */
export declare function ns(x: readonly number[], options?: Omit<SplineBasisOptions, "degree" | "warnOutside">): SplineBasis;
/**
 * The basis evaluated at new x with the knots of a fitted one (bs extrapolates the end polynomials, with R's warning;
 * ns linearly). Equivalent to R's `predict()`. For bs and ns bases.
 *
 * @example
 * ```ts
 * predictBasis(ns([1, 2, 3, 4, 5], { df: 2 }), [6]).basis; // [[0.13446, 1.4104]]
 * ```
 *
 * @param fit Spline basis specification returned by {@link bs} or {@link ns}.
 * @param newx New predictor values at which to evaluate the stored basis.
 * @category Smoothing
 */
export declare function predictBasis(fit: SplineBasis, newx: readonly number[]): SplineBasis;
/**
 * A spline in polynomial form (R's npolySpline, ppolySpline or polySpline): Taylor coefficients (value, slope, second
 * derivative / 2, third / 6) of the piece to the right of each knot.
 *
 * @category Smoothing
 */
export interface PolySpline {
    /** "npolySpline" (natural), "ppolySpline" (periodic) or "polySpline" (backSpline's). */
    kind: "npolySpline" | "ppolySpline" | "polySpline";
    /** The knots. */
    knots: number[];
    /** One row of 4 coefficients per knot. */
    coefficients: number[][];
    /** The period of a periodic spline. */
    period?: number;
}
/**
 * A spline in B-spline form (R's nbSpline or pbSpline).
 *
 * @category Smoothing
 */
export interface BSpline {
    /** "nbSpline" (natural) or "pbSpline" (periodic). */
    kind: "nbSpline" | "pbSpline";
    /** The full knot sequence. */
    knots: number[];
    /** The B-spline coefficients. */
    coefficients: number[];
    /** The order (4: cubic). */
    order: number;
    /** The period of a periodic spline. */
    period?: number;
}
/**
 * A spline object of the splines package.
 *
 * @category Smoothing
 */
export type SplineObject = PolySpline | BSpline;
/**
 * Options for {@link interpSpline}.
 *
 * @category Smoothing
 */
export interface InterpSplineOptions {
    /** Return the B-spline form (nbSpline) instead of the polynomial form (npolySpline). Default `false`. */
    bSpline?: boolean;
}
/**
 * The natural cubic interpolation spline through (x, y) (second derivative 0 at the ends, linear beyond them).
 * Equivalent to `splines::interpSpline()` in R. Unlike R, a scale of x of 1e8 or 1e-8 works (R: "system is
 * computationally singular"); beyond about 1e+-100 the polynomial pieces' coefficients (in units of 1 / x^3) leave
 * the range of the doubles (the B-spline form, `bSpline: true`, does not). R's `period` (ignored by R) and `ord`
 * (failing in R) are not offered.
 *
 * @example
 * ```ts
 * interpSpline([1, 2, 4, 5, 7, 8, 10], [1, 3, 2, 6, 5, 8, 9]).coefficients[0]; // [1, 2.8334, 0, -0.83342]
 * ```
 *
 * @throws RangeError for fewer than 4 points, repeated x, or missing or infinite values.
 * @param x Numeric predictor values, strictly increasing and without duplicates.
 * @param y Numeric response values corresponding to `x`.
 * @param options See {@link InterpSplineOptions}; controls boundary conditions and whether a B-spline representation is returned.
 * @category Smoothing
 */
export declare function interpSpline(x: readonly number[], y: readonly number[], options?: InterpSplineOptions): SplineObject;
/**
 * Options for {@link periodicSpline}.
 *
 * @category Smoothing
 */
export interface PeriodicSplineOptions {
    /** The period. Default `2 pi`. */
    period?: number;
    /** The order of the spline (at least 2). Default `4`. */
    ord?: number;
}
/**
 * The periodic interpolation spline through (x, y) with the given period (B-spline form on knots wrapped by the
 * period). Equivalent to `splines::periodicSpline()` in R.
 *
 * @example
 * ```ts
 * const xs = Array.from({ length: 15 }, (_, i) => -Math.PI + ((i + 1) * 2 * Math.PI) / 15);
 * predictSpline(periodicSpline(xs, xs.map(Math.sin)), [1]).y; // [0.84146]
 * ```
 *
 * @throws RangeError for an ord below 2, fewer than ord points, repeated x, missing values, or a range of x not below
 *   the period.
 * @param x Numeric predictor values spanning less than one period.
 * @param y Numeric response values corresponding to `x`.
 * @param options See {@link PeriodicSplineOptions}; controls the period and spline order.
 * @category Smoothing
 */
export declare function periodicSpline(x: readonly number[], y: readonly number[], options?: PeriodicSplineOptions): BSpline;
/**
 * The polynomial form of a spline (npolySpline from nbSpline, ppolySpline from pbSpline). Equivalent to
 * `splines::polySpline()` in R.
 *
 * @example
 * ```ts
 * polySpline(interpSpline([1, 2, 4, 5, 7, 8, 10], [1, 3, 2, 6, 5, 8, 9], { bSpline: true })).coefficients[1]![0]; // 3
 * ```
 *
 * @param s Spline object to convert to its piecewise-polynomial representation.
 * @category Smoothing
 */
export declare function polySpline(s: SplineObject): PolySpline;
/**
 * Evaluates a spline object (or a derivative, 0 to 3) at x. Natural splines extrapolate linearly; periodic ones wrap x
 * into a period; backSpline's result is NaN outside its knots. Equivalent to R's `predict()`. For spline objects.
 *
 * @example
 * ```ts
 * predictSpline(interpSpline([1, 2, 4, 5, 7, 8, 10], [1, 3, 2, 6, 5, 8, 9]), [0, 1.5]).y; // [-1.8334, 2.3125]
 * ```
 *
 * @throws RangeError for a derivative outside 0..3 or a missing x.
 * @param s Spline object to evaluate.
 * @param x Predictor values at which to evaluate the spline.
 * @param options Optional derivative order (`deriv`), default 0 for the function itself.
 * @category Smoothing
 */
export declare function predictSpline(s: SplineObject, x: readonly number[], options?: {
    deriv?: number;
}): {
    /** The points the spline was evaluated at (the input `x`). */
    x: number[];
    /** The values of the spline (or of its derivative) at `x`. */
    y: number[];
};
/**
 * The inverse of a monotone interpolation spline, as a spline in polynomial form on the fitted values. Equivalent to
 * `splines::backSpline()` in R. The interior pieces are cubic Hermite pieces with the slopes 1 / f'; the end pieces are
 * R's quadratic or linear pieces (found from R's output). Unlike R, a decreasing spline is inverted correctly (R's
 * result is garbage), and a spline in polynomial form that backSpline returned is taken too (its inverse is the spline
 * through the original points; R has no method for it).
 *
 * @example
 * ```ts
 * const b = backSpline(interpSpline([1, 2, 3, 5, 8], [1, 2.5, 3, 6, 9]));
 * predictSpline(b, [3.5]).y; // [3.6069]
 * ```
 *
 * @throws RangeError for a periodic spline, fewer than 4 knots, or a spline that is not strictly monotone.
 * @param s Strictly monotone spline object to invert.
 * @category Smoothing
 */
export declare function backSpline(s: SplineObject): PolySpline;
/**
 * The knots of a spline object. Equivalent to `splines::splineKnots()` in R.
 *
 * @example
 * ```ts
 * splineKnots(interpSpline([1, 2, 4, 5], [1, 3, 2, 6])); // [1, 2, 4, 5]
 * ```
 *
 * @param s Spline object whose knot sequence is returned.
 * @category Smoothing
 */
export declare function splineKnots(s: SplineObject): number[];
/**
 * The order of a spline object (4 for the cubic polynomial forms). Equivalent to `splines::splineOrder()` in R.
 *
 * @example
 * ```ts
 * splineOrder(interpSpline([1, 2, 4, 5], [1, 3, 2, 6])); // 4
 * ```
 *
 * @param s Spline object whose order is returned.
 * @category Smoothing
 */
export declare function splineOrder(s: SplineObject): number;
