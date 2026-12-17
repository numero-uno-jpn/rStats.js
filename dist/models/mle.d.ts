import { type OptimControl, type OptimMethod, type OptimResult } from "../optim/optim.js";
/**
 * Named parameter values (parameter name to value), as in `start`, `fixed`, `lower`, `upper` and the fitted `coef`.
 *
 * @category Regression
 */
export type MleParams = Record<string, number>;
/**
 * Options for {@link mle}.
 *
 * @category Regression
 */
export interface MleOptions {
    /** The starting values of the parameters, by name (required: every parameter of the likelihood). */
    start: MleParams;
    /** Parameters held at given values. */
    fixed?: MleParams;
    /** Lower bounds of free parameters (then L-BFGS-B). */
    lower?: MleParams;
    /** Upper bounds of free parameters (then L-BFGS-B). */
    upper?: MleParams;
    /** optim's method. Default `"BFGS"`, or `"L-BFGS-B"` with bounds. */
    method?: OptimMethod;
    /** optim's control. */
    control?: OptimControl;
    /** The number of observations (for BIC): a whole number, as R's slot of class integer (a fraction is an error). */
    nobs?: number;
}
/**
 * Result of {@link mle}.
 *
 * @category Regression
 */
export interface MleFit {
    /** All the parameters (the fixed ones too). */
    coef: MleParams;
    /** The names of the free parameters, in order. */
    free: string[];
    /** The covariance of the free parameters' estimates (rows and columns in the order of `free`). */
    vcov: number[][];
    /** The minimum of the minus log-likelihood. */
    min: number;
    /** The log-likelihood at the estimates. */
    logLik: number;
    /** The number of free parameters. */
    df: number;
    /** The number of observations, when given (NaN otherwise). */
    nobs: number;
    /** -2 logLik + 2 df. */
    aic: number;
    /** -2 logLik + log(nobs) df (NaN without nobs). */
    bic: number;
    /** The optim method used. */
    method: OptimMethod;
    /** optim's result. */
    details: OptimResult | null;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Maximum likelihood estimation by minimising a minus log-likelihood with optim. Equivalent to `stats4::mle()` in R. The
 * likelihood is a function of an object of named parameters; `start` names them all. The covariance is the inverse of
 * the numerical hessian at the optimum.
 *
 * @example
 * ```ts
 * const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
 * const nll = (p: Record<string, number>) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda! - lgamma(v + 1), 0);
 * mle(nll, { start: { lambda: 5 }, nobs: 11 }).coef.lambda; // 11.545
 * ```
 *
 * @throws RangeError for names in `fixed` or the bounds that are not in `start`, or a singular hessian.
 * @param minuslogl Negative log-likelihood function evaluated at a named parameter record.
 * @param options See {@link MleOptions}; supplies starting values, bounds, fixed parameters, and optimizer controls.
 * @category Regression
 */
export declare function mle(minuslogl: (p: MleParams) => number, options: MleOptions): MleFit;
/**
 * The coefficient table of an mle fit: estimates and standard errors of the free parameters, and -2 logLik. Equivalent
 * to `stats4::summary()` in R. For an mle fit.
 *
 * @example
 * ```ts
 * const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
 * const nll = (p: Record<string, number>) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda! - lgamma(v + 1), 0);
 * mleSummary(mle(nll, { start: { lambda: 5 } })).stdError; // [1.0245]
 * ```
 *
 * @param fit Result returned by {@link mle}.
 * @category Regression
 */
export declare function mleSummary(fit: MleFit): {
    /** The names of the free parameters. */
    names: string[];
    /** The estimates of the free parameters. */
    estimate: number[];
    /** The standard errors, the square roots of the diagonal of the covariance matrix. */
    stdError: number[];
    /** Minus twice the log-likelihood at the estimate. */
    m2logL: number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit, then `"NaNs
     * produced"` when a variance is negative (its standard error is NaN; experiments/check134-C2-misc.json).
     */
    warnings: string[];
};
/**
 * Options for {@link mleProfile}.
 *
 * @category Regression
 */
export interface MleProfileOptions {
    /** The free parameters to profile (names or 0-based indices). Default: all. */
    which?: readonly (string | number)[];
    /** The largest number of steps in each direction. Default `100`. */
    maxsteps?: number;
    /** zmax = qnorm(1 - alpha / 2). Default `0.01`. */
    alpha?: number;
    /** The largest |z| (default from `alpha`). */
    zmax?: number;
    /** The step in standard errors. Default zmax / 5. */
    del?: number;
}
/**
 * The profile of one parameter: z and the parameters' values at each grid point, in increasing order of the parameter.
 *
 * @category Regression
 */
export interface MleProfile {
    /** The parameter profiled. */
    name: string;
    /** The signed root of the likelihood ratio at each point. */
    z: number[];
    /** All the free parameters' values at each point (rows), in the order of `free`. */
    parVals: number[][];
}
/**
 * The likelihood profiles of the free parameters of an mle fit, on R's grid (steps of del standard errors until |z|
 * reaches zmax). Equivalent to `stats4::profile()` in R. For an mle fit.
 *
 * @example
 * ```ts
 * const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
 * const nll = (p: Record<string, number>) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda! - lgamma(v + 1), 0);
 * mleProfile(mle(nll, { start: { lambda: 5 } }))[0]!.z.length;
 * ```
 *
 * @param fit Result returned by {@link mle}.
 * @param options See {@link MleProfileOptions}; selects the parameter and profile-likelihood evaluation range.
 * @category Regression
 */
export declare function mleProfile(fit: MleFit, options?: MleProfileOptions): MleProfile[];
/**
 * Options for {@link mleConfint}.
 *
 * @category Regression
 */
export interface MleConfintOptions {
    /** The free parameters (names or 0-based indices). Default: all. */
    parm?: readonly (string | number)[];
    /** The confidence level. Default `0.95`. */
    level?: number;
    /** `"exact"` (default): the roots of the profile likelihood; `"spline"`: R's interpolation of its profile grid. */
    method?: "exact" | "spline";
}
/**
 * Profile-likelihood confidence intervals of the free parameters of an mle fit. Equivalent to `stats4::confint()` in
 * R. With the exact roots of the profile likelihood by default (R interpolates its profile grid: `method:
 * "spline"` gives R's values; R's are about 1e-4 relative off the roots on smooth likelihoods, more near a bound). NaN
 * where the profile does not reach the level (R: NA).
 *
 * @example
 * ```ts
 * const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
 * const nll = (p: Record<string, number>) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda! - lgamma(v + 1), 0);
 * mleConfint(mle(nll, { start: { lambda: 5 } })).lower; // [9.6522]
 * ```
 *
 * @param fit Result returned by {@link mle}.
 * @param options See {@link MleConfintOptions}; selects parameters and the confidence level.
 * @category Regression
 */
export declare function mleConfint(fit: MleFit, options?: MleConfintOptions): {
    /** The names of the parameters with an interval. */
    names: string[];
    /** The lower limits, in the order of `names`. */
    lower: number[];
    /** The upper limits, in the order of `names`. */
    upper: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit, then `"NaNs
     * produced"` when a variance is negative (R then stops with an error; the limits here are NaN).
     */
    warnings: string[];
};
