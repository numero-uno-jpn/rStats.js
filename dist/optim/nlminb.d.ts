/**
 * The control of {@link nlminb} (R's `control`; the last seven are accepted without effect on rStats.js's method).
 *
 * @category Numerical methods
 */
export interface NlminbControl {
    /** The largest number of evaluations of the objective. Default `200`. */
    evalMax?: number;
    /** The largest number of iterations. Default `150`. */
    iterMax?: number;
    /** Stop when the objective falls to this value (a non-negative objective). Default `0`. */
    absTol?: number;
    /** The relative tolerance of the objective. Default `1e-10`. */
    relTol?: number;
    /** The relative tolerance of the parameters. Default `1.5e-8`. */
    xTol?: number;
    /** Accepted (R's false-convergence tolerance). */
    xfTol?: number;
    /** Accepted (R's smallest step). */
    stepMin?: number;
    /** Accepted (R's largest step). */
    stepMax?: number;
    /** Accepted (R's singular-convergence tolerance). */
    singTol?: number;
    /** Accepted (R's initial scale). */
    scaleInit?: number;
    /** Accepted (R's finite-difference step factor). */
    diffG?: number;
    /** Accepted (R's tracing interval; nothing is printed). */
    trace?: number;
}
/**
 * Options for {@link nlminb}.
 *
 * @category Numerical methods
 */
export interface NlminbOptions {
    /** The gradient of the objective. Default: central differences. */
    gradient?: (x: number[]) => number[];
    /** The hessian of the objective (rows), used to refine the solution. */
    hessian?: (x: number[]) => number[][];
    /**
     * The scaling of the parameters (recycled): the minimisation works on scale * x, as R's PORT routines, so that
     * parameters of very different sizes can be given steps of one size (scale about 1 / the parameter's size). Default `1`.
     */
    scale?: number | readonly number[];
    /** The control. */
    control?: NlminbControl;
    /** Lower bounds (recycled). Default `-Infinity`. */
    lower?: number | readonly number[];
    /** Upper bounds (recycled). Default `Infinity`. */
    upper?: number | readonly number[];
}
/**
 * Result of {@link nlminb}.
 *
 * @category Numerical methods
 */
export interface NlminbResult {
    /** The point found. */
    par: number[];
    /** The objective there. */
    objective: number;
    /** 0 for success, 1 otherwise. */
    convergence: number;
    /** The number of iterations. */
    iterations: number;
    /** The evaluations of the objective and of the gradient. */
    evaluations: [number, number];
    /** PORT's message for the kind of ending. */
    message: string;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Minimises a function subject to bounds on its parameters. Equivalent to R's `nlminb()`. The solution agrees with
 * R's to R's tolerances (relTol 1e-10, xTol 1.5e-8); the method (L-BFGS-B, with projected Newton steps when a hessian
 * is given) and its counts are rStats.js's own, and the message names the same kinds of ending as R's PORT messages.
 *
 * @example
 * ```ts
 * const fr = (x: number[]) => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
 * nlminb([-1.2, 1], fr).par; // [1, 1]
 * nlminb([3, 3], (x) => (x[0]! + 1) ** 2 + (x[1]! - 2) ** 2, { lower: 0 }).par; // [0, 2]
 * ```
 *
 * @throws RangeError for an empty start, lower > upper, a non-finite objective at the start, or a gradient of the wrong
 *   length or with missing values.
 * @category Numerical methods
 */
export declare function nlminb(start: readonly number[], objective: (x: number[]) => number, options?: NlminbOptions): NlminbResult;
