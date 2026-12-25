import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import type { Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link grubbsTest}.
 *
 * @category Hypothesis tests
 */
export interface GrubbsTestOptions {
    /** Grubbs test type. Only 10 is supported (11 and 20 are a RangeError). Default 10. */
    type?: 10 | 11 | 20;
    /**
     * Test the value at the other end of the sample from the one farthest from the mean (the lowest when the highest is
     * farther). Default false.
     */
    opposite?: boolean;
    /**
     * Use a two-sided p-value: twice the one-sided p-value, at most 1. Default false. (outliers' `grubbs.test` reflects a
     * doubled p-value above 1 to 2 minus it, so a sample without outliers gets a two-sided p near 0; rStats.js does not,
     * from 1.48.0.)
     */
    twoSided?: boolean;
}
/**
 * Result of Grubbs' test for one outlier.
 *
 * @category Hypothesis tests
 */
export interface GrubbsTestResult extends DataUsageResult {
    /** Description of the test (R's `method`). */
    method: string;
    /** Grubbs G and U statistics, in that order. */
    statistic: [number, number];
    /** Names corresponding to the two entries of `statistic`. */
    statisticName: ["G", "U"];
    /**
     * P-value for the selected tail and sidedness: the one-sided upper-tail probability of G, or with `twoSided` twice
     * that, at most 1.
     */
    pValue: number;
    /** Text description of the alternative hypothesis. */
    alternative: string;
    /** Warnings produced while evaluating the test. */
    warnings: string[];
}
/**
 * Cumulative distribution of the type-10 Grubbs statistic. Vectorised over q.
 * Equivalent to R's `outliers::pgrubbs()`. Type 10 only.
 *
 * @param q Statistic value(s).
 * @param n Sample size.
 * @param type Only 10 is supported (11 and 20 are a RangeError).
 *
 * @category Distributions
 */
export declare function pgrubbs<T extends Vectorizable>(q: T, n: number, type?: number): VectorResult<T>;
/**
 * Quantile of the type-10 Grubbs statistic. Vectorised over p.
 * Equivalent to R's `outliers::qgrubbs()`. Type 10 only.
 *
 * @param p Probability value(s).
 * @param n Sample size.
 * @param type Only 10 is supported (11 and 20 are a RangeError).
 *
 * @category Distributions
 */
export declare function qgrubbs<T extends Vectorizable>(p: T, n: number, type?: number): VectorResult<T>;
/**
 * Grubbs' test for one outlier. Type 10 tests the value farthest from the mean (the highest or the lowest; the highest
 * on a tie, also a tie up to rounding), or with `opposite` the value at the other end, and reports G and U. The alternative names the value as R
 * prints it (15 significant digits). NaN observations are omitted; infinities are rejected. A constant sample has undefined statistics and p = NaN.
 * The two-sided p-value (`twoSided`) is min(1, 2 × the one-sided p-value); outliers' reflects it to 2 − 2p above 1.
 *
 * Equivalent to R's `outliers::grubbs.test()`. Type 10 only.
 *
 * @param x Numeric sample.
 * @param options Type, tail and sidedness.
 *
 * @category Hypothesis tests
 */
export declare function grubbsTest(x: Sample, options?: GrubbsTestOptions): GrubbsTestResult;
