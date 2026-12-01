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
 * centred at the mode of the integrand with its curvature (to about 1e-13 relative with 40 nodes for these smooth,
 * log-concave integrands), and its derivatives in eta and in tau (numerically stable at tau = 0, where it is the
 * density itself).
 */
export declare function logIntegrated(m: TableMargins, eta: number, tau: number, nodes?: number): number;
