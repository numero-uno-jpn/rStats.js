import { type DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link powerTransform}.
 *
 * @category Descriptive statistics
 */
export interface PowerTransformOptions {
    /** The transformation: "bcPower" (Box-Cox, strictly positive values; default) or "yjPower" (Yeo-Johnson). */
    family?: "bcPower" | "yjPower";
    /** The confidence level of the Wald interval of lambda. Default `0.95`. */
    confLevel?: number;
}
/**
 * A likelihood ratio test of one value of lambda, in {@link powerTransform}'s result.
 *
 * @category Descriptive statistics
 */
export interface PowerTransformTest {
    /** Twice the difference of the log-likelihoods. */
    statistic: number;
    /** Degrees of freedom (1). */
    df: number;
    /** The chi-squared p-value. */
    pValue: number;
}
/**
 * Result of {@link powerTransform}.
 *
 * @category Descriptive statistics
 */
export interface PowerTransformResult extends DataUsageResult {
    /** The maximum likelihood estimate of lambda (not rounded). */
    lambda: number;
    /** Its standard error, from the second derivative of the profile log-likelihood at the estimate. */
    se: number;
    /** The Wald interval lambda -/+ z se. */
    confInt: [number, number];
    /** The confidence level of `confInt`. */
    confLevel: number;
    /** The likelihood ratio tests of lambda = 0 (the logarithm) and lambda = 1 (no change of shape). */
    tests: {
        lambda0: PowerTransformTest;
        lambda1: PowerTransformTest;
    };
    /** The Gaussian log-likelihood of x at `lambda`, the Jacobian of the transformation included. */
    logLik: number;
    /** The family used. */
    family: "bcPower" | "yjPower";
    /** The number of values used (missing values left out). */
    n: number;
    /** Warnings. */
    warnings: string[];
}
/**
 * The maximum likelihood estimate of the parameter of a Box-Cox or Yeo-Johnson transformation of one sample towards
 * normality, with its standard error, Wald interval and likelihood ratio tests of lambda = 0 and 1. Equivalent to
 * `car::powerTransform()` in R. It takes a single variable, and its result also holds what car's `summary` prints.
 *
 * The values are a sample: their order plays no part, and lambda is continuous. For Box-Cox the estimate does not
 * depend on the unit of `x`; a Yeo-Johnson estimate does (it transforms 1 + |x|). The estimate is the maximum of the
 * likelihood to full precision; car's optimiser stops at about 1e-6, and on some samples without converging. `logLik`
 * includes the constants of the normal density (car's `value` is -logLik - n/2 (log(2 pi) + 1)). With only 2 different
 * values a transformation cannot change the shape of the sample; lambda is then returned with a warning. For a time
 * series with a trend or seasons see {@link boxCoxLambda}.
 *
 * The transformation of the values by the estimate is {@link boxCox}(x, lambda) or {@link yjPower}(x, lambda).
 *
 * @example
 * ```ts
 * const x = [1.2, 3.4, 2.2, 8.9, 15.1];
 * powerTransform(x).lambda;                          // -0.099481
 * powerTransform(x, { family: "yjPower" }).lambda;   // -0.295240
 * ```
 *
 * @throws RangeError for infinite values, fewer than 2 different values, a value of 0 or below with "bcPower", an
 *   unknown family and a `confLevel` outside (0, 1).
 * @param x The sample; missing values are left out.
 * @param options See {@link PowerTransformOptions}.
 * @category Descriptive statistics
 */
export declare function powerTransform(x: readonly number[], options?: PowerTransformOptions): PowerTransformResult;
/**
 * The Yeo-Johnson transformation: for x >= 0 the Box-Cox transformation of x + 1, ((x + 1)^lambda - 1) / lambda
 * (log(x + 1) at lambda = 0); for x < 0 minus that of 1 - x with 2 - lambda, -((1 - x)^(2 - lambda) - 1) / (2 - lambda)
 * (-log(1 - x) at lambda = 2). Equivalent to `car::yjPower()` in R. It is computed exactly at and accurately near
 * lambda = 0 and 2 (car takes the logarithm within about 1e-6 of them).
 *
 * @example
 * ```ts
 * yjPower([-2, -0.5, 0, 1, 3], 0.5); // [-2.79743495, -0.55807820, 0, 0.82842712, 2]
 * ```
 *
 * @param x Numeric values to transform; missing values stay missing.
 * @param lambda The power parameter; see {@link powerTransform} for its estimate.
 * @category Descriptive statistics
 */
export declare function yjPower(x: readonly number[], lambda: number): number[];
