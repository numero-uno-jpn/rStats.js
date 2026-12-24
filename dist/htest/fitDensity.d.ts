/** The names of the densities (MASS::fitdistr's, those that smoothRoc fits) */
export declare const FIT_DENSITIES: readonly ["normal", "logistic", "lognormal", "log-normal", "exponential", "gamma", "weibull", "cauchy", "geometric", "poisson"];
/**
 * The fitted density of `x`, as a function of a grid.
 *
 * @param name A name of {@link FIT_DENSITIES} (abbreviations are accepted).
 * @param x The observations of one class.
 */
export declare function fittedDensity(name: string, x: readonly number[]): (grid: readonly number[]) => number[];
