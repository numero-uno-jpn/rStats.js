/** A table's margins: n1, n2 the group sizes, m1 the events (the support of the first cell lo..hi). */
export interface TableMargins {
    x: number;
    n1: number;
    n2: number;
    m1: number;
    lo: number;
    hi: number;
    lc: Float64Array;
}
export declare function tableMargins(a: number, b: number, c: number, d: number): TableMargins;
/**
 * -1 for a table whose first cell is at the lower end of its range, 1 at the upper end, 0 inside; undefined for a table
 * with one possible value (an empty group, no events or only events), whose likelihood is 1 for every parameter
 */
export declare const tableEnd: (m: TableMargins) => -1 | 0 | 1 | undefined;
/**
 * log P(X = x) at the log odds ratio t, with its first two derivatives in t (the mean and the variance of X under t):
 * d/dt = x - E(X), d2/dt2 = -Var(X).
 */
export declare function logDensity(m: TableMargins, t: number): {
    ll: number;
    d1: number;
    d2: number;
};
export declare function gaussHermite(n: number): {
    x: number[];
    w: number[];
};
/**
 * log of the integral over b ~ N(0, tau2) of P(X = x | log odds ratio eta + b), by adaptive Gauss-Hermite quadrature
 * centred at the mode of the integrand with its curvature (with 40 nodes to about 1e-13 up to tau = 1, 1e-7 at 2 and
 * only 1e-2 at 16, where the integrand is a normal density cut off on one side: {@link wideIntegral}). At tau = 0
 * it is the density itself.
 */
export declare function logIntegrated(m: TableMargins, eta: number, tau: number, nodes?: number): number;
/**
 * The same integral as a function of (eta, tau) by the trapezoid rule, exact to rounding for every
 * tau >= 1 (below, {@link logIntegrated} is). The generating
 * polynomial of the hypergeometric distribution has real roots only, so the density is analytic in the log odds ratio up
 * to pi off the real axis, and the error of the rule falls off as exp(-2 pi d / h) for a strip of half-width d. The
 * nodes are the multiples of a step h that does for every such (eta, tau): 0.4, or half a standard deviation of the
 * narrowest integrand where that is less (the first cell is a sum of hi - lo independent indicators, so its variance is
 * at most (hi - lo) / 4). The densities at the nodes, the expensive part, are thus computed once for a table. The terms are
 * added from the mode outwards until they no longer count (the integrand has one mode).
 *
 * A table whose first cell is at an end of its range has a density that tends to 1 on one side, and the terms reach out
 * to 9 tau. For a large tau it is integrated by parts: P(X = lo | t) = P(T > t) for a random variable T with the density
 * f(t) = P(X = lo | t) (E(X | t) - lo), which is as narrow as that of the other tables, and the integral is the
 * integral of f(t) pnorm((t - eta) / tau); the upper end likewise.
 */
export declare function wideIntegral(m: TableMargins): WideIntegral;
/** See {@link wideIntegral} */
export interface WideIntegral {
    /** log of the integral over b ~ N(0, tau2) of P(X = x | log odds ratio eta + b) */
    logLik(eta: number, tau: number): number;
}
