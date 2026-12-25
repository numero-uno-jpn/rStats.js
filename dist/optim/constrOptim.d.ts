import { type OptimControl, type OptimMethod, type OptimResult } from "./optim.js";
/**
 * Options for {@link constrOptim}.
 *
 * @category Numerical methods
 */
export interface ConstrOptimOptions {
    /** The gradient of f; required for `"BFGS"` and `"CG"`. */
    grad?: (theta: number[]) => number[];
    /** The barrier's weight. Default `1e-4`. */
    mu?: number;
    /** optim's control (fnscale -1 maximises). */
    control?: OptimControl;
    /** optim's method. Default `"Nelder-Mead"` without `grad`, `"BFGS"` with it. */
    method?: OptimMethod;
    /** The largest number of outer iterations. Default `100`. */
    outerIterations?: number;
    /** The relative tolerance of the outer iterations. Default `1e-5`. */
    outerEps?: number;
    /** Also optim's hessian of the barrier objective at the solution. Default `false`. */
    hessian?: boolean;
}
/**
 * Result of {@link constrOptim}.
 *
 * @category Numerical methods
 */
export interface ConstrOptimResult extends OptimResult {
    /** The number of outer iterations. */
    outerIterations: number;
    /** The barrier's value at the solution. */
    barrierValue: number;
}
/**
 * Minimises a function subject to linear inequality constraints ui theta - ci >= 0, by an adaptive logarithmic barrier
 * around optim. Equivalent to R's `constrOptim()`. The starting value must be strictly inside the feasible region.
 * `value` is f at the solution; the barrier keeps the solution slightly inside the region (about mu away).
 *
 * @param theta The initial parameter vector, which must lie strictly inside the feasible region.
 * @param f The objective function to minimize.
 * @param ui The constraint matrix; each row defines one linear inequality in `theta`.
 * @param ci The constraint bounds corresponding to the rows of `ui`.
 * @param options Gradient, optimization method, barrier, and outer-iteration settings.
 * @example
 * ```ts
 * const fr = (x: number[]) => 100 * (x[1] - x[0] * x[0]) ** 2 + (1 - x[0]) ** 2;
 * // x <= 0.9 and x - y >= 0.1
 * constrOptim([0.5, 0], fr, [[-1, 0], [1, -1]], [-0.9, 0.1]).par; // about [0.889, 0.789]
 * ```
 *
 * @throws RangeError for a start that is not strictly feasible, dimensions that do not agree, or a gradient-based
 *   method without `grad`.
 * @category Numerical methods
 */
export declare function constrOptim(theta: readonly number[], f: (theta: number[]) => number, ui: readonly (readonly number[])[], ci: readonly number[], options?: ConstrOptimOptions): ConstrOptimResult;
