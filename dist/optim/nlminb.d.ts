/**
 * The control of {@link nlminb} (R's `control`; the last six are accepted without effect on rStats.js's method).
 *
 * A value out of the range R's PORT routines accept (given with each key below) is refused as R refuses it: nlminb
 * returns the start unchanged with objective 0, convergence 1, no iterations or evaluations and the message
 * "'control' component 'diff.g' = 2, is out of range" (R's name of the key and its value as C's `%g`), after one
 * evaluation of the objective at the start (R's warning "NA/NaN function evaluation" where it is NA or NaN). When
 * several are out of range the message names one, in R's order: diffG, scaleInit, singTol, stepMax, stepMin, xfTol,
 * xTol, relTol, absTol.
 *
 * @category Numerical methods
 */
export interface NlminbControl {
    /** The largest number of evaluations of the objective. Default `200`. */
    evalMax?: number;
    /** The largest number of iterations. Default `150`. */
    iterMax?: number;
    /** Stop when the objective falls to this value (a non-negative objective). Finite and at least 0. Default `0`. */
    absTol?: number;
    /** The relative tolerance of the objective. From the machine epsilon (2.2e-16) to 0.1. Default `1e-10`. */
    relTol?: number;
    /** The relative tolerance of the parameters. From 0 to 1. Default `1.5e-8`. */
    xTol?: number;
    /** Accepted (R's false-convergence tolerance). From 0 to 1. */
    xfTol?: number;
    /** Accepted (R's smallest step). Finite and above 0. */
    stepMin?: number;
    /** Accepted (R's largest step). Finite and above 0. */
    stepMax?: number;
    /** Accepted (R's singular-convergence tolerance). From 0 to 1. */
    singTol?: number;
    /** Accepted (R's initial scale). Finite and at least -10. */
    scaleInit?: number;
    /** Accepted (R's finite-difference step factor). Above the machine epsilon (2.2e-16, included) and at most 1. */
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
 * Where a first search cannot be trusted (an objective below 1 in size, where that method's stopping test is absolute;
 * a failed line search; a value not finite on the way; a non-negative objective with a parameter beyond 1e10 times its
 * start; an objective beyond 2^100 at the start; a coordinate, or a valley of parameters nearly collinear in the data,
 * that still leads down) it searches again from the point found, and keeps the second result only where it is better.
 * The counts then add up both searches; the few calls that look whether a coordinate leads down are not counted.
 *
 * @param start The initial parameter vector.
 * @param objective The objective function to minimize.
 * @param options Parameter bounds, scaling, optional derivatives, and optimization controls.
 * @example
 * ```ts
 * const fr = (x: number[]) => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
 * nlminb([-1.2, 1], fr).par; // [1, 1]
 * nlminb([3, 3], (x) => (x[0]! + 1) ** 2 + (x[1]! - 2) ** 2, { lower: 0 }).par; // [0, 2]
 * ```
 *
 * @throws RangeError for an empty start, a scale not positive and finite, lower > upper, a non-finite objective at the
 *   start, or a gradient of the wrong length or with missing values (a control value out of its range is not an error:
 *   the start is returned with convergence 1, as R, see {@link NlminbControl}).
 * @category Numerical methods
 */
export declare function nlminb(start: readonly number[], objective: (x: number[]) => number, options?: NlminbOptions): NlminbResult;
