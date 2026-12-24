import { type UnirootOptions } from "../numerics/integrate.js";
/**
 * R's match.arg: the value in full, also from an unambiguous abbreviation; `name` (the option's) for the error of a
 * null value
 */
export declare function matchChoice<T extends string>(value: string | null | undefined, choices: readonly T[], name?: string): T;
/** Whether a quantity is to be solved for: null, or omitted when R gives it no default */
export declare const isUnknown: (v: unknown) => v is null | undefined;
export declare function checkExactlyOne(values: readonly unknown[], message: string): void;
/**
 * The x for which f(x), a power, is the power asked for, by uniroot as R's power functions call it. R's absolute
 * tolerance of eps^0.25 = 1.2e-4 is no precision for a root of that size or for a power that is steep in x (data in
 * metres instead of millimetres: a variance within the groups of 3.2e-5 came out as 4e-13, the lower end of the
 * interval, whose power is 1 and not the 0.8 asked for). R's root is kept where it has the power asked for to 0.5 % of
 * the smaller of the power and 1 - power (0.001 at a power of 0.8), and any other is refined to the precision of the
 * doubles, unless `exact` is false (a tolerance given by the user)
 */
export declare function solveFor(f: (x: number) => number, power: number, lower: number, upper: number, options?: UnirootOptions, exact?: boolean): number;
/** As {@link solveFor}, for a significance level: a root below 2e-4 is refined whatever its power (1.49.2) */
export declare function solveLevel(f: (x: number) => number, power: number, lower: number, upper: number, options?: UnirootOptions, exact?: boolean): number;
/** pt(q, df, ncp) in one tail */
export declare const ptNcp: (q: number, df: number, ncp: number, lowerTail: boolean) => number;
/**
 * Options for {@link powerTTest}. The quantity given as `null` (or omitted, for those without a default) is solved for.
 *
 * @category Effect sizes and power
 */
export interface PowerTTestOptions {
    /** Number of observations (per group). */
    n?: number | null;
    /** True difference in means. */
    delta?: number | null;
    /** Standard deviation. Default `1`. */
    sd?: number | null;
    /** Significance level. Default `0.05`. */
    sigLevel?: number | null;
    /** Power of the test. */
    power?: number | null;
    /** `"two.sample"` (default), `"one.sample"` or `"paired"`. */
    type?: "two.sample" | "one.sample" | "paired" | (string & {});
    /** `"two.sided"` (default) or `"one.sided"`. */
    alternative?: "two.sided" | "one.sided" | (string & {});
    /** Two-sided: count the probability of rejecting in the wrong direction too. Default `false`. */
    strict?: boolean;
    /** Tolerance of the root finding. Default `eps^0.25`. */
    tol?: number;
}
/**
 * Result of {@link powerTTest}: R's power.htest with the solved quantity filled in.
 *
 * @category Effect sizes and power
 */
export interface PowerTTestResult {
    /** Number of observations (per group, or of pairs). */
    n: number;
    /** True difference in means. */
    delta: number;
    /** Standard deviation. */
    sd: number;
    /** Significance level (R's `sig.level`). */
    sigLevel: number;
    /** Power of the test. */
    power: number;
    /** `"two.sided"` or `"one.sided"`. */
    alternative: "two.sided" | "one.sided";
    /** A note on the sample size. */
    note?: string;
    /** Description of the calculation. */
    method: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Power of a one- or two-sample t test, or the sample size, difference, standard deviation or significance level
 * for a given power. Equivalent to R's `power.t.test()`.
 *
 * @param options See {@link PowerTTestOptions}; provide all but one quantity to solve for the remaining one.
 *
 * @example
 * ```ts
 * powerTTest({ n: 20, delta: 1 }).power;           // 0.8689528016921269
 * powerTTest({ delta: 0.5, power: 0.8 }).n;        // 63.765763714280546
 * ```
 *
 * @category Effect sizes and power
 */
export declare function powerTTest(options?: PowerTTestOptions): PowerTTestResult;
/**
 * Options for {@link powerPropTest}. The quantity given as `null` (or omitted, for those without a default) is solved for.
 *
 * @category Effect sizes and power
 */
export interface PowerPropTestOptions {
    /** Number of observations per group. */
    n?: number | null;
    /** Probability in one group. */
    p1?: number | null;
    /** Probability in the other group. */
    p2?: number | null;
    /** Significance level. Default `0.05`. */
    sigLevel?: number | null;
    /** Power of the test. */
    power?: number | null;
    /** `"two.sided"` (default) or `"one.sided"`. */
    alternative?: "two.sided" | "one.sided" | (string & {});
    /** Two-sided: count the probability of rejecting in the wrong direction too. Default `false`. */
    strict?: boolean;
    /** Tolerance of the root finding. Default `eps^0.25`. */
    tol?: number;
}
/**
 * Result of {@link powerPropTest}.
 *
 * @category Effect sizes and power
 */
export interface PowerPropTestResult {
    /** Number of observations per group. */
    n: number;
    /** Probability in one group. */
    p1: number;
    /** Probability in the other group. */
    p2: number;
    /** Significance level (R's `sig.level`). */
    sigLevel: number;
    /** Power of the test. */
    power: number;
    /** `"two.sided"` or `"one.sided"`. */
    alternative: "two.sided" | "one.sided";
    /** A note on the sample size. */
    note: string;
    /** Description of the calculation. */
    method: string;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Power of the test of two proportions, or the sample size, a probability or the significance level for a given
 * power. Equivalent to R's `power.prop.test()`.
 *
 * @param options See {@link PowerPropTestOptions}; provide all but one quantity to solve for the remaining one.
 * @returns See {@link PowerPropTestResult}. An unknown proportion is the one between 0 and `p2` (for `p1`) or between
 * `p1` and 1 (for `p2`) where there is one, and lies in [0, 1] always; one on the other side of the known proportion
 * comes with R's warning (R gives it for `p2` above 1 only, and has an error for `p1` with `p2` = 0 and `p2` with `p1` = 1).
 * @throws RangeError if no proportion in [0, 1] has the power asked for (R returns one below 0 or above 1, for `p1`
 * above 1 without a warning), or for an invalid option.
 *
 * @example
 * ```ts
 * powerPropTest({ n: 50, p1: 0.5, p2: 0.75 }).power;   // 0.7401659013313878
 * ```
 *
 * @category Effect sizes and power
 */
export declare function powerPropTest(options?: PowerPropTestOptions): PowerPropTestResult;
/**
 * Options for {@link powerAnovaTest}. The quantity given as `null` (or omitted, for those without a default) is solved for.
 *
 * @category Effect sizes and power
 */
export interface PowerAnovaTestOptions {
    /** Number of groups. */
    groups?: number | null;
    /** Number of observations per group. */
    n?: number | null;
    /** Variance between the groups' means. */
    betweenVar?: number | null;
    /** Variance within the groups. */
    withinVar?: number | null;
    /** Significance level. Default `0.05`. */
    sigLevel?: number | null;
    /** Power of the test. */
    power?: number | null;
}
/**
 * Result of {@link powerAnovaTest}.
 *
 * @category Effect sizes and power
 */
export interface PowerAnovaTestResult {
    /** Number of groups. */
    groups: number;
    /** Number of observations per group. */
    n: number;
    /** Variance between the groups' means (R's `between.var`). */
    betweenVar: number;
    /** Variance within the groups (R's `within.var`). */
    withinVar: number;
    /** Significance level (R's `sig.level`). */
    sigLevel: number;
    /** Power of the test. */
    power: number;
    /** A note on the sample size. */
    note: string;
    /** Description of the calculation. */
    method: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/** Whether an F test's power is taken from the normal approximation (df1 finite, both above 1e16) */
export declare const hugeDf: (df1: number, df2: number) => boolean;
/**
 * The power P[F > qf(sig)] of an F test with noncentrality ncp where both degrees of freedom exceed 1e16 (df2 may be
 * Infinity). There the critical value 1 + O(df^-1/2) keeps only a few significant digits beyond 1 in doubles (and
 * rounds to 1 for the largest), so that pf(qf(...)) loses the test; F = (χ²(df1, λ)/df1) / (χ²_df2/df2) is normal
 * instead, with mean 1 + μ, μ = λ/df1, and variance 2 (1 + 2μ)/df1 + 2 (1 + μ)²/df2 (2/df1 + 2/df2 under the null),
 * to within O(df1^-1/2) in the power (about 1e-8 at 1e16, 1e-10 at 1e20).
 * The standard deviation is formed as a hypot so that (1 + μ)² does not overflow.
 */
export declare function fPowerHugeDf(df1: number, df2: number, ncp: number, sig: number): number;
/**
 * Power of the F test of a balanced one-way analysis of variance, or one of the other quantities for a given power.
 * Equivalent to R's `power.anova.test()`.
 *
 * @param options See {@link PowerAnovaTestOptions}; provide all but one quantity to solve for the remaining one.
 *
 * @example
 * ```ts
 * powerAnovaTest({ groups: 4, n: 5, betweenVar: 1, withinVar: 3 }).power;   // 0.3535594237229933
 * ```
 *
 * @category Effect sizes and power
 */
export declare function powerAnovaTest(options?: PowerAnovaTestOptions): PowerAnovaTestResult;
