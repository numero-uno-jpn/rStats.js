/**
 * Options for {@link nlm}.
 *
 * @category Numerical methods
 */
export interface NlmOptions {
    /** Also the hessian at the minimum (forward second differences). Default `false`. */
    hessian?: boolean;
    /** The typical size of each parameter. Default `1`. */
    typsize?: number | readonly number[];
    /** The typical size of f at the minimum. Default: 1, or |f| at the start when that is smaller (R: 1). */
    fscale?: number;
    /**
     * The number of significant digits of f, an integer (a fraction is truncated toward 0, as R): a negative value means
     * 15 (the digits of a double), 0 is an error ("minimization function has no good digits in nlm"). Default `12`.
     */
    ndigit?: number;
    /** The tolerance of the scaled gradient. Default `1e-6`. */
    gradtol?: number;
    /** The largest scaled step. Default max(1000 sqrt(sum((p / typsize)^2)), 1000). */
    stepmax?: number;
    /** The smallest relative step. Default `1e-6`. */
    steptol?: number;
    /** The largest number of iterations. Default `100`. */
    iterlim?: number;
}
/**
 * Result of {@link nlm}.
 *
 * @category Numerical methods
 */
export interface NlmResult {
    /** The value of f at the estimate. */
    minimum: number;
    /** The point found. */
    estimate: number[];
    /** The gradient there (analytic, or the last finite differences). */
    gradient: number[];
    /** The hessian there (with `hessian: true`). */
    hessian?: number[][];
    /** R's codes: 1 and 2 a solution, 3 the last step failed, 4 the iteration limit, 5 the step limit exceeded five times. */
    code: number;
    /** The number of iterations. */
    iterations: number;
    /** R's warnings. */
    warnings: string[];
}
/**
 * What the objective function of {@link nlm} returns: the value, or the value with its `gradient`.
 *
 * @category Numerical methods
 */
export type FnValue = number | {
    /** The value of the function. */
    value: number;
    /** The analytic gradient at the point, one element per parameter. Optional. */
    gradient?: readonly number[];
};
/**
 * Minimises a function by a quasi-Newton method with a line search. Equivalent to R's `nlm()`. f returns a number, or
 * an object with the value and its analytic gradient. The estimate agrees with R's to about gradtol (R stops at the
 * same tolerance); the iteration counts are rStats.js's own. Where the search stops with code 2 or 3 (and `steptol` is
 * not above its default) but the Newton step of the hessian by differences is large and lowers f, it goes on from
 * there, so f is called for that hessian at such a stop.
 *
 * @param f The objective function; it returns a value or a value with its analytic gradient.
 * @param p The initial parameter vector.
 * @param options Convergence tolerances, parameter and objective scales, and iteration settings.
 * @example
 * ```ts
 * nlm((x) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2, [10, 10]).estimate; // [1, 2]
 * ```
 *
 * @throws RangeError for an empty or missing parameter, a non-finite value at the start, or invalid limits.
 * @category Numerical methods
 */
export declare function nlm(f: (x: number[]) => FnValue, p: readonly number[], options?: NlmOptions): NlmResult;
