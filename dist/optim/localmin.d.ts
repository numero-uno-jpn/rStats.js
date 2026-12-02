/** Default tolerance .Machine$double.eps^0.25, as in R's optimize */
export declare const LOCALMIN_TOL: number;
export interface LocalMinResult {
    /** Location of the minimum */
    x: number;
    /** f at x (the last value computed there) */
    fx: number;
    /** Number of evaluations of f */
    evaluations: number;
}
/**
 * A local minimum of f in [lower, upper], to within about 3 tol + 2 sqrt(eps) |x| (Brent's localmin).
 *
 * @param tol - Tolerance (default .Machine$double.eps^0.25).
 * @param eps - The relative part of the tolerance, tol1 = eps |x| + tol / 3 (default sqrt(.Machine$double.eps), as
 *   optimize; smooth.spline's control.spar uses 2e-8).
 * @param maxit - The largest number of iterations (default: no limit, as optimize; smooth.spline's maxit is 500).
 */
export declare function localMin(f: (x: number) => number, lower: number, upper: number, tol?: number, eps?: number, maxit?: number): LocalMinResult;
