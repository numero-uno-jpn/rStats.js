import type { DataFrame } from "../models/modelFrame.js";
import { type FormulaGroupLevelsOptions } from "./testFormula.js";
import { type Alternative, type HTest, type Sample } from "./types.js";
import { type TestNaActionOptions } from "../models/naAction.js";
/**
 * Options for {@link ansariTest}.
 *
 * @category Hypothesis tests
 */
export interface AnsariTestOptions extends TestNaActionOptions, FormulaGroupLevelsOptions {
    /** Alternative hypothesis (unambiguous abbreviations accepted). Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
    /**
     * Exact p-value. Default: exact when both samples have fewer than 50 values and there are no ties. The exact
     * distribution keeps 2 (m + 1) (floor((m + n + 1)^2 / 4) + 1) doubles and makes m + n passes over half of them;
     * beyond 2^24 doubles or 2^32 steps (m = n = 203, or m = 1 and n = 2047) it is a RangeError (R computes it however
     * large).
     */
    exact?: boolean;
    /** Compute a confidence interval for the ratio of scales and its estimate (R's `conf.int`). Default `false`. */
    confInt?: boolean;
    /** Confidence level of the interval. Default `0.95`. */
    confLevel?: number;
}
/**
 * Ansari-Bradley test that two samples differ in scale. Equivalent to R's `ansari.test()`.
 * `NaN` values are dropped.
 *
 * With `confInt: true`, `confInt` is the interval for the ratio of the scales of `x` and `y` (the exact one takes ratios
 * that differ only by floating-point rounding as ties) and `estimate` its
 * estimate, both computed with the locations taken as 0 (exact without ties when both samples have fewer than 50
 * values, otherwise by the normal approximation, whose limits are roots found to a tolerance of 1e-4 as in R). Limits
 * that cannot be formed (the samples differ in location) are `NaN`. With ties and `exact` unset or `true`, R fails
 * ("object 'cint' not found"); rStats.js returns the normal-approximation interval, as with `exact: false`, and the
 * warnings R gives before it stops. With the normal approximation, R can return an end of its search range as the
 * estimate although the statistic crosses its mean inside the range: the estimate here is that crossing.
 *
 * @param x First numeric sample; `NaN` values are omitted.
 * @param y Second numeric sample; `NaN` values are omitted.
 * @param options See {@link AnsariTestOptions}.
 *
 * @example
 * ```ts
 * const r = ansariTest([-2, -1, 1, 2], [-4, -3, 3, 4], { confInt: true });
 * r.confInt;  // [0.25, 0.6666666666666666]
 * r.estimate; // 0.41666666666666663
 * ```
 *
 * There is also a formula form, `ansariTest("y ~ g", data, options)` (next overload).
 *
 * @category Hypothesis tests
 */
export declare function ansariTest(x: Sample, y: Sample, options?: AnsariTestOptions): HTest;
/**
 * Ansari-Bradley test from a formula and a data frame. As R's `ansari.test(formula, data)`: `"y ~ g"`
 * compares the two levels of `g` (the first level is `x`). Only the variables of the formula count: the rows where
 * one of them is missing are dropped.
 *
 * @param formula `"y ~ g"`.
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options See {@link AnsariTestOptions}.
 */
export declare function ansariTest(formula: string, data: DataFrame, options?: AnsariTestOptions): HTest;
