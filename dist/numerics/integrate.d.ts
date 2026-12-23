/**
 * Options for {@link integrate}.
 *
 * @category Numerical methods
 */
export interface IntegrateOptions {
    /** Maximum number of subintervals. Default `100`. */
    subdivisions?: number;
    /** Relative accuracy requested. Default `eps^0.25` (about 1.2e-4). */
    relTol?: number;
    /** Absolute accuracy requested. Default `relTol`. */
    absTol?: number;
    /** Throw when QUADPACK reports a problem (default `true`); otherwise return the result with its code. */
    stopOnError?: boolean;
}
/**
 * Result of {@link integrate}.
 *
 * @category Numerical methods
 */
export interface IntegrateResult {
    /** The estimate of the integral. */
    value: number;
    /** Estimate of the absolute error. */
    absError: number;
    /** Number of subintervals used. */
    subdivisions: number;
    /** QUADPACK's code: 0 OK, 1 maximum number of subdivisions reached, 2 roundoff error, 3 bad integrand
     *  behaviour, 4 roundoff error in the extrapolation table, 5 probably divergent, 6 invalid input. */
    ier: number;
    /** R's message for `ier`. */
    message: string;
}
/**
 * Integral of a function of one variable over a finite or infinite range. Equivalent to R's `integrate()`.
 *
 * @param f The function to integrate.
 * @param lower The lower limit of integration.
 * @param upper The upper limit of integration.
 * @param options Integration accuracy and subdivision settings.
 * @example
 * ```ts
 * integrate((x) => Math.exp(-x * x / 2), -Infinity, Infinity).value; // 2.506628274115034 (sqrt(2 pi) = 2.5066282746310002)
 * ```
 *
 * @category Numerical methods
 */
export declare function integrate(f: (x: number) => number, lower: number, upper: number, options?: IntegrateOptions): IntegrateResult;
/**
 * Options for {@link optimize}.
 *
 * @category Numerical methods
 */
export interface OptimizeOptions {
    /** Maximise instead of minimise. Default `false`. */
    maximum?: boolean;
    /** Accuracy. Default `eps^0.25`. */
    tol?: number;
}
/**
 * Minimum (or maximum) of a function of one variable on an interval, by Brent's golden-section and parabolic
 * search. Equivalent to R's `optimize()`. `optimum` is the location (R's `minimum`/`maximum`) and `objective` the
 * function there. `lower` and `upper` must be finite and `lower` less than `upper`, as in R. The search takes NaN and
 * Infinity as the largest double and -Infinity as the most negative, warning as R does (through
 * {@link setWarningHandler}): "NA/NaN replaced by maximum positive value", "Inf replaced by maximum positive value",
 * "-Inf replaced by maximally negative value" (of the value searched, -f with `maximum`).
 *
 * @param f The scalar-valued function to minimize or maximize.
 * @param lower The finite lower endpoint of the search interval.
 * @param upper The finite upper endpoint of the search interval.
 * @param options Settings for minimization or maximization and search accuracy.
 * @example
 * ```ts
 * optimize((x) => (x - 1 / 3) ** 2, 0, 1).optimum; // 0.3333333333333333
 * ```
 *
 * @category Numerical methods
 */
export declare function optimize(f: (x: number) => number, lower: number, upper: number, options?: OptimizeOptions): {
    /** Location of the minimum or maximum (R's `minimum` or `maximum`). */
    optimum: number;
    /** Value of the function there. */
    objective: number;
};
/**
 * {@link optimize} with its warnings returned rather than reported (optim's method "Brent" keeps them in its own, as R)
 *
 * @internal
 */
export declare function optimizeWarned(f: (x: number) => number, lower: number, upper: number, options?: OptimizeOptions): {
    optimum: number;
    objective: number;
    warnings: string[];
};
/**
 * Options for {@link uniroot}.
 *
 * @category Numerical methods
 */
export interface UnirootOptions {
    /** Accuracy. Default `eps^0.25`. */
    tol?: number;
    /** Maximum number of iterations. Default `1000`. */
    maxiter?: number;
    /**
     * Extend the interval when f has the same sign at both ends: `"yes"` (both ways), `"downX"` (f decreasing),
     * `"upX"` (f increasing) or `"no"` (default). A unique prefix is accepted and anything else is an error, as in R.
     */
    extendInt?: "no" | "yes" | "downX" | "upX";
    /** f(lower), when already known. */
    fLower?: number;
    /** f(upper), when already known. */
    fUpper?: number;
}
/**
 * Result of {@link uniroot}.
 *
 * @category Numerical methods
 */
export interface UnirootResult {
    /** The root found. */
    root: number;
    /** f at the root. */
    fRoot: number;
    /** Iterations used (including those extending the interval). */
    iter: number;
    /** Iterations used to extend the interval (NaN when it was not extended). */
    initIt: number;
    /** Brent's estimate of the precision of the root. */
    estimPrec: number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): "NA/NaN replaced by maximum
     * positive value", "Inf replaced by maximum positive value" or "-Inf replaced by maximally negative value" where f is
     * not finite at an end or in the search (since 1.35.1), then `"_NOT_ converged in maxiter iterations"` when Brent's
     * method used its `maxiter` iterations (those extending the interval not counted, as R).
     */
    warnings: string[];
}
/**
 * A root of a function of one variable in an interval, by Brent's zeroin. Equivalent to R's `uniroot()`.
 *
 * @param f The scalar-valued function whose root is sought.
 * @param lower The lower endpoint of the interval containing the root.
 * @param upper The upper endpoint of the interval containing the root.
 * @param options Root-search accuracy, iteration limit, and interval-extension settings.
 * @example
 * ```ts
 * uniroot((x) => x * x - 2, 0, 2, { tol: 1e-12 }).root; // 1.4142135623731364
 * ```
 *
 * @category Numerical methods
 */
export declare function uniroot(f: (x: number) => number, lower: number, upper: number, options?: UnirootOptions): UnirootResult;
/**
 * {@link uniroot} without the check of tol > 0: the internal callers that run Brent's method until the bracket is as
 * narrow as the doubles allow (tol = 0, the noncentrality roots of src/htest/effectSize.ts) or whose tolerance is
 * scaled by a standard error (src/internal/uniroot.ts)
 *
 * @internal
 */
export declare function unirootCore(f: (x: number) => number, lower: number, upper: number, options?: UnirootOptions): UnirootResult;
