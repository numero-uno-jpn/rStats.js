/**
 * The relative slack of the comparison of two probabilities in a two-sided exact p-value: only for rounding, so that
 * outcomes exactly as likely as the observed one count. Values that are equal by whole-number arithmetic or by symmetry
 * differ by up to 2.3e-13 (2 x 2 tables with column totals up to 3e5), 1.1e-13 (2 x 2 x K), 5.2e-16 (binomial) and 5e-13
 * (Poisson, the rounding of the mean included): experiments/exact-ties-1521. R's slack is 1e-7, which also takes in outcomes that are more likely: the
 * p-value of [[82, 83], [177, 260]] was 0.0525 for 0.0430 (1.52.1, claude-code-work #260). Where the probabilities are
 * ratios of whole numbers it only picks the pairs that are compared in them (below)
 */
export declare const TIE_SLACK = 1e-11;
/**
 * Whether P(X = y) <= P(X = x) for the central hypergeometric distribution (column totals m and n, first row k), decided
 * in whole numbers: P(i + 1)/P(i) = (m - i)(k - i)/((i + 1)(n - k + i + 1)), multiplied over the i between x and y
 */
export declare function isHyperAtMost(y: number, x: number, m: number, n: number, k: number): boolean;
/**
 * The whole numbers proportional to P(S = s), S the sum of independent central hypergeometric cells (column totals m and
 * n, first row k, of each table), as a function of s - (the smallest S); undefined where they would take too long
 */
export declare function sumWeights(tables: readonly {
    m: number;
    n: number;
    k: number;
}[]): ((j: number) => bigint) | undefined;
/** a + b (both in 0..2^52 - 1) modulo 2^52 */
export declare function addTags(a: number, b: number): number;
/**
 * A whole number for k! such that the sums of the tags (modulo 2^52) of two products of factorials agree where the
 * products are equal: the sum over the prime factors of k! of a fixed scrambled number for each prime. Different products
 * agree by a chance of about 2^-52
 */
export declare function factorialTag(k: number): number;
