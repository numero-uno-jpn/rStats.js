import { type DD } from "../special/dd.js";
import { type Bounded, type Cut } from "./lanes.js";
import type { DataDropReason, Usage } from "./dataUsage.js";
/** Values read by the sums: an array, or the Float64Array of scaled values that a centering makes (1.37.1) */
export type Values = readonly number[] | Float64Array;
/** Whether every value is finite (a plain loop: every() with a callback is slow on long vectors) */
export declare function allFinite(x: Values): boolean;
/** The deviations of a centering as two arrays (high and low parts of the double-double values) */
interface Deviations {
    hi: Float64Array;
    lo: Float64Array;
}
/**
 * Running sum of finite values in double-double that does not overflow: its value is (s[0] + s[1]) 2^shift. shift
 * is 0 until an addition would overflow; from then on the values are added scaled by 2^-shift
 */
export interface WideSum {
    s: DD;
    shift: number;
}
export declare function wideSum(): WideSum;
/** Adds the finite value v to acc; n is the number of values the sum will have in all */
export declare function wideSumAdd(acc: WideSum, v: number, n: number): void;
/** The value of the sum rounded to double (±Infinity beyond the range) */
export declare function wideSumValue(acc: WideSum): number;
/** v 2^k for an integer k, in two steps so that 2^k itself does not overflow or underflow */
export declare function ldexp(v: number, k: number): number;
/** {@link ldexp} of every value of x with one k */
export declare function ldexpAll(x: readonly number[], k: number): number[];
/** v 2^k for any integer k (beyond the +-2046 of ldexp), in steps of at most 2^1000 */
export declare function ldexpWide(v: number, k: number): number;
/** The double nearest to a sum known within a bound, undefined where the bound leaves two */
export declare function settled({ s, lost }: Bounded): number | undefined;
/** The mean and the sum of squared deviations of x from plain additions, with bounds */
export interface QuickMoments {
    cut: Cut;
    /** The sum of x - cut.c */
    sum: Bounded;
    mean: Bounded;
    ss: Bounded;
    /** splitSquares's `squares` */
    squares: number;
}
/** {@link QuickMoments} of at least LANES_MIN values; undefined where they do not apply (lanes.ts, cutOf) */
export declare function quickMoments(x: Values): QuickMoments | undefined;
/** The sum of products of the deviations of two variables of one length, from their quickMoments */
export declare const quickProducts: (x: QuickMoments, y: QuickMoments) => Bounded;
/** The unbiased variance of x where {@link quickMoments} settles its rounding */
export declare function quickVariance(x: Values): number | undefined;
/** The unbiased covariance of x and y (of one length) where their {@link quickMoments} settle its rounding */
export declare function quickCovariance(x: QuickMoments, y: QuickMoments): number | undefined;
/** The mean of x rounded to a double, where one pass of plain additions settles it (NaN values: undefined) */
export declare function quickMean(x: Values): number | undefined;
/** Mean as double-double. x contains no NaN and has length >= 1 */
export declare function meanDD(x: Values): DD;
export declare function mean(x: readonly number[]): number;
/** Unbiased variance. NaN for length below 2 (R's var gives NA) */
export declare function variance(x: readonly number[]): number;
/**
 * The mean and the unbiased variance of x together, with the bits of {@link mean} and {@link variance}: the variance
 * needs the mean, so the two calls take it twice (1.49.1). x contains no NaN
 */
export declare function meanVariance(x: readonly number[]): {
    mean: number;
    variance: number;
};
/**
 * Sample standard deviation from the scaled deviations: sqrt(sum d^2 / (n - 1)) in the coordinates 2^-k, times 2^k.
 * The same bits as sqrt(variance(x)) where the variance is a normal number (the square root of 4^k y is 2^k sqrt(y)),
 * and the right value where it overflows or underflows (sd of c(-1e308, -1e308, -1e308, -1e308, 1.5e308) is 1.118e308
 * while its variance is 1.25e616). x contains no NaN
 */
export declare function standardDeviation(x: readonly number[]): number;
/** Unbiased covariance. x and y have the same length and contain no NaN */
export declare function covariance(x: readonly number[], y: readonly number[]): number;
/** {@link covariance} of two vectors given by their centerings (at least 2 values), for several pairs of the same vectors */
export declare function covarianceOf(cx: Center, cy: Center): number;
/** Binary exponent k that brings the largest finite absolute value into [1, 2) (0 when there is none) */
export declare function unitExponent(groups: readonly (readonly number[])[]): number;
/**
 * The deviations from the mean of x scaled by 2^-k (the scaling first, see the rules above), in double-double, with k
 * and the scaled mean. undefined when x has an infinite value (the mean is not finite)
 */
export declare function centered(x: readonly number[]): {
    d: DD[];
    k: number;
    mean: DD;
} | undefined;
/**
 * The scaling and the mean of a centering ({@link centered}) without the deviations: the values scaled by 2^-k (as a
 * Float64Array when k != 0), the double-double mean, and the terms of ddSub([v, 0], mean) that do not depend on v
 * (n1 = -mean[0], s6 and e8 of subFromTerms). undefined when x has an infinite value
 */
export interface Center {
    xs: Values;
    k: number;
    mean: DD;
    n1: number;
    s6: number;
    e8: number;
}
export declare function center(x: readonly number[]): Center | undefined;
/** {@link centered} with the deviations as two arrays (no array per value) */
export declare function centeredParts(x: readonly number[]): (Deviations & {
    k: number;
    mean: DD;
}) | undefined;
/**
 * sum dx[i] dy[i] in double-double over two centerings, the deviations formed in the loop (crossSum's steps on the
 * deviations of centered, without storing them); cx === cy for the sum of squares
 */
export declare function sumProducts(cx: Center, cy: Center | undefined): DD;
/**
 * The sums of products sxy, sxx, syy of two centerings in double-double (pearsonDD's loop), the deviations formed in
 * the loop
 */
export declare function sumProducts3(cx: Center, cy: Center): [DD, DD, DD];
/** The sums of products sxy, sxx, syy of two centerings, in double-double (pearsonDD's loop, on scalars) */
export declare function crossSums3(x: Deviations, y: Deviations): [DD, DD, DD];
/**
 * (x - mean) / sd, from the scaled deviations (no overflow or underflow at any scale). NaN values when the standard
 * deviation is 0 or x has fewer than 2 values or an infinite one
 */
export declare function standardize(x: readonly number[]): number[];
/**
 * Moments of groups on one common scale 2^-k (see the rules above): per group the size, mean, within sum of squares
 * and variance (NaN below 2 values), the grand mean, the between and pooled within sums of squares (accumulated in
 * double-double), and the scaled values. Means are scaled back by 2^k, sums of squares and variances by 2^2k
 */
export interface GroupMoments {
    k: number;
    groups: number[][];
    n: number[];
    mean: number[];
    ss: number[];
    variance: number[];
    grandMean: number;
    ssBetween: number;
    ssWithin: number;
    /** What `centred` leaves out: {@link farOrigin} of the scaled values (0 for ordinary data) */
    origin: number;
    /** The means less `origin`, for differences of means */
    centred: number[];
    /** The grand mean less `origin` */
    centredGrand: number;
}
/**
 * A value from which the differences to all the data are exact, for data far from 0 against their spread (timestamps,
 * identifiers); 0 for other data. A mean near 1e9 rounded to a double is off by up to 6e-8, and so is the difference of
 * two such means: the means are then taken of the data less this value. Every value lies within abs(o) / 1024 of o, so that
 * the subtraction is exact (Sterbenz); 0 where one does not, and for constant data. (R rounds the means: its t.test and
 * oneway.test are off there; claude-code-work #32)
 */
export declare function farOrigin(groups: readonly (readonly number[])[]): number;
/** x less {@link farOrigin}'s value (x itself for 0) */
export declare const lessOrigin: (x: readonly number[], o: number) => readonly number[];
/** mx - my, the means of x and y, without the rounding of the two means for data far from 0 ({@link farOrigin}) */
export declare function meanDifference(x: readonly number[], y: readonly number[], mx: number, my: number): number;
/** mx - mu, mx the mean of x, without the rounding of the mean where the data lie far from 0 and mu among them */
export declare function meanLess(x: readonly number[], mu: number, mx: number): number;
export declare function groupMoments(groups: readonly (readonly number[])[]): GroupMoments;
/** x - y for paired values, both scaled by one 2^-k first (so the differences cannot overflow), with k */
export declare function pairedDifferences(x: readonly number[], y: readonly number[]): {
    d: number[];
    k: number;
};
/**
 * Satterthwaite's degrees of freedom (sum w)^2 / sum(w^2 / df) of a sum of independent variance estimates w with
 * degrees of freedom df. The w are scaled by a power of 2 first (no rounding), so the squares neither overflow nor
 * underflow when the w do not; the ratio does not depend on the units of the data. The form of irr's icc (the same
 * order of operations); tTest, cohensD and gamesHowellTest use R's forms below and this only where those are not finite
 */
export declare function satterthwaiteDf(w: readonly number[], df: readonly number[]): number;
/**
 * Welch's degrees of freedom in the form of R's t.test and effectsize: se^4 / sum(se_i^4 / df_i) with se_i = sqrt(w_i)
 * and se = sqrt(sum se_i^2), on the w scaled by an even power of 2 (exact, also through sqrt, so the same bits as R
 * wherever R's terms are in range, and no overflow). {@link satterthwaiteDf} where that is not finite and positive
 * (revision of review 2)
 */
export declare function satterthwaiteDfSe(w: readonly number[], df: readonly number[]): number;
/**
 * Welch's degrees of freedom in the form of PMCMRplus's gamesHowellTest: A^2 / sum(s2_i^2 / (n_i^2 (n_i - 1))) with
 * A = sum s2_i / n_i, for the group variances s2 and sizes n, scaled as {@link satterthwaiteDfSe} (revision of review 2)
 */
export declare function satterthwaiteDfPM(s2: readonly number[], n: readonly number[]): number;
/**
 * Sum (accumulated in double-double without overflow, then rounded; ±Infinity beyond the double range). With
 * infinite or NaN values, as in double arithmetic
 */
export declare function sum(x: readonly number[]): number;
/**
 * Ranks (ties get the average rank, R's rank(ties.method = "average")). x contains no NaN.
 * Equality is decided by exact comparison
 */
export declare function rank(x: readonly number[]): number[];
/** Size of each group of ties (only those of size 2 or more). x contains no NaN */
export declare function tieCounts(x: readonly number[]): number[];
/**
 * Array with NaN removed (R's x[!is.na(x)]). The positions removed are recorded in `sink` (dataUsage, 1.46.0) as
 * missing values of `variable`.
 */
export declare function dropNaN(x: readonly number[], sink?: Usage, variable?: string): number[];
/** Whether a value is NaN */
export declare function hasNaN(x: ArrayLike<number>): boolean;
/**
 * Keep only the pairs where neither x nor y is NaN (R's complete.cases). The pairs removed are recorded in `sink`
 * (dataUsage, 1.46.0) for `reason` (the variables `names`, the member missing)
 */
export declare function completePairs(x: readonly number[], y: readonly number[], sink?: Usage, reason?: DataDropReason, names?: readonly [string, string]): [number[], number[]];
/**
 * d^2 / e, as for a Pearson chi-squared term. When d^2 overflows (or loses precision below the normal range) although
 * the quotient is representable, it is formed as (d / sqrt(e))^2 instead
 */
export declare function squareOver(d: number, e: number): number;
/**
 * a b / n, as for an expected count from two margins. When the product overflows, underflows or is subnormal (with a
 * and b not 0), the three are scaled to [1, 2) by powers of 2 and the exponents added back at the end
 */
export declare function productOver(a: number, b: number, n: number): number;
/**
 * Data scaled by a power of 2, 2^-k, so that the largest finite absolute value is in [1, 2) (k = 0 when there is
 * none). The scaling adds no rounding error, so statistics that do not depend on the units (t, F, chi-squared,
 * ratios of variances, degrees of freedom) come out as from the original data, but their squares and variances
 * can no longer overflow or underflow. Quantities with units are multiplied back by 2^k (see ldexp)
 */
export declare function scaleToUnit(groups: readonly (readonly number[])[]): {
    groups: number[][];
    k: number;
};
/**
 * Euclidean norm sqrt(sum x_i^2): the plain sum where it is in range (so the value is unchanged there), otherwise from
 * the values divided by the largest |x_i| (as BLAS's dnrm2), so that squares of values around 1e200 or 1e-200 neither
 * overflow nor underflow
 */
export declare function norm2(x: readonly number[]): number;
export {};
