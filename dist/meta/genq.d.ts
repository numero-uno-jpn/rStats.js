/**
 * P(sum_j lambda_j chi2_1 <= q) for lambda_j >= 0: Ruben's (1962) series sum_k c_k P(chi2_{r + 2k} <= q / beta) with
 * beta = 2 lmin lmax / (lmin + lmax), or, when the series would be long, Imhof's (1961) integral, with up to 8 weights
 * the numerical inversion of the Laplace transform.
 * Not an R function.
 *
 * @param q0 Threshold for the weighted chi-squared sum.
 * @param lambda0 Nonnegative eigenvalue weights, one per chi-squared component.
 * @category Meta-analysis
 */
export declare function pWeightedChisq(q0: number, lambda0: readonly number[]): number;
/**
 * The generalised Q interval for tau2 (Jackson 2013) with study weights a: Q_a = sum a (y - mu_a)^2 follows
 * sum lambda chi2_1 with lambda the eigenvalues of S^(1/2) (A - a a' / sum a) S^(1/2), S = diag(v + tau2); the bounds
 * solve P(Q_a <= q_obs) = 1 - alpha/2 and alpha/2 (0 when not reached).
 * Not an R function.
 *
 * @param y Study-level effect estimates.
 * @param v Study-level sampling variances corresponding to `y`.
 * @param a Nonnegative study weights used in the generalized Q statistic.
 * @param level Confidence level for the interval.
 * @category Meta-analysis
 */
export declare function genqInterval(y: readonly number[], v: readonly number[], a: readonly number[], level: number): [number, number];
/**
 * The parts of the generalised Q statistic Q_a = (y - X b_a)' A (y - X b_a), b_a the least squares fit with the
 * weights a: Q_a, P_a = A - A X (X'A X)^-1 X'A (Q_a = y'P_a y), and the number of positive eigenvalues of
 * S^(1/2) P_a S^(1/2) (the weighted studies less the coefficients). P_a depends on X only through its column space, so
 * the columns other than the intercept are shifted and scaled first, and a is divided by its largest value: Q_a and P_a
 * are returned for a / max(a) (they scale with it; the estimators, the cdf and the standard error do not).
 */
export declare function genqParts(y: readonly number[], X: readonly (readonly number[])[], a0: readonly number[]): {
    q: number;
    P: number[][];
    rank: number;
};
/**
 * The tau2 values where P(Q_a <= q_obs | tau2) equals each target (0 when it is at or below the target already at
 * tau2 = 0): the median-unbiased estimator for the target 1/2 (Viechtbauer 2021) and the bounds of the generalised Q
 * interval for 1 - alpha/2 and alpha/2 (Jackson 2013), with moderators.
 * Not an R function.
 */
export declare function genqRoots(y: readonly number[], v: readonly number[], X: readonly (readonly number[])[], a: readonly number[], targets: readonly number[]): number[];
/**
 * The generalised method-of-moments estimator of tau2 with the weights a (DerSimonian and Kacker 2007): E Q_a =
 * tr(P_a V) + tau2 tr(P_a), so tau2 = (Q_a - tr(P_a V)) / tr(P_a), truncated at 0, and its standard error
 * sqrt(2 tr(P_a M P_a M)) / tr(P_a) at M = V + tau2 I (Var Q_a under normality), evaluated at `at` (the GENQM estimate
 * for that estimator).
 * Not an R function.
 */
export declare function genqMoments(y: readonly number[], v: readonly number[], X: readonly (readonly number[])[], a: readonly number[]): {
    tau2: number;
    se: (t2: number) => number;
};
