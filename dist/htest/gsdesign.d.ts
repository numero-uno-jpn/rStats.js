/**
 * Options shared by {@link gsdesignNormal}, {@link gsdesignBinomial} and {@link gsdesignSurvival}.
 *
 * @category Effect sizes and power
 */
export interface GsdesignOptions {
    /** Allocation ratio: r experimental per 1 control, positive. Default `1`. */
    r?: number;
    /** The significance level (type I error), in (0, 1). Default `0.05`. */
    sigLevel?: number;
    /**
     * The power, in (0, 1) and above the one-sided level of the test (`sigLevel / 2` two-sided, `sigLevel` one-sided),
     * the power with no effect. Default `0.8`.
     */
    power?: number;
    /** The exponent of the efficacy boundary C t^(-deltaEb): `0` Pocock, `0.5` O'Brien-Fleming (the default). */
    deltaEb?: number;
    /** The exponent of the futility boundary (Pocock 0 to O'Brien-Fleming 0.5); omitted: no futility boundary. */
    deltaFb?: number;
    /** `"two.sided"` (default) or `"one.sided"`. */
    alternative?: "two.sided" | "one.sided" | (string & {});
}
/**
 * Options of {@link gsdesignBinomial}.
 *
 * @category Effect sizes and power
 */
export interface GsdesignBinomialOptions extends GsdesignOptions {
    /** Standardise by the pooled variance p̄(1 − p̄)(1 + 1/r) instead of pC(1 − pC) + pE(1 − pE)/r. Default `false`. */
    pooledVariance?: boolean;
    /** Casagrande, Pike and Smith's continuity correction of the sample size. Default `true`. */
    CPS?: boolean;
}
/**
 * Options of {@link gsdesignNormal}.
 *
 * @category Effect sizes and power
 */
export interface GsdesignNormalOptions extends GsdesignOptions {
    /** The standard deviation, positive. Default `1`. */
    sd?: number;
}
/**
 * Result of {@link gsdesignNormal}, {@link gsdesignBinomial} and {@link gsdesignSurvival}.
 *
 * @category Effect sizes and power
 */
export interface GsdesignResult {
    /** The information fractions of the looks. */
    ifrac: number[];
    /** The significance level. */
    sigLevel: number;
    /** The power. */
    power: number;
    /** `"two.sided"` or `"one.sided"`. */
    alternative: "two.sided" | "one.sided";
    /** The exponent of the efficacy boundary. */
    deltaEb: number;
    /** The exponent of the futility boundary (absent without one). */
    deltaFb?: number;
    /**
     * The efficacy boundary on the z scale at each look (clinfun's `effbdry`): stop for efficacy when the statistic (its
     * absolute value, two-sided) reaches it.
     */
    efficacyBoundary: number[];
    /** The futility boundary at each look (clinfun's `futbdry`; non-binding): stop for futility below it. */
    futilityBoundary?: number[];
    /** The expected value θ of the statistic at the last look under the alternative (the drift). */
    drift: number;
    /** Normal and binomial data: the total sample size of both arms (clinfun's `sample.size`). */
    sampleSize?: number;
    /** Survival: the total number of events (clinfun's `num.events`). */
    numEvents?: number;
    /** Warnings. */
    warnings: string[];
}
/**
 * Group sequential design for comparing two means: the efficacy boundaries (and optional futility boundaries) of the
 * looks at the information fractions `ifrac`, and the total sample size. Equivalent to `clinfun::gsdesign.normal()`
 * in R.
 *
 * The efficacy boundary on the z scale is C t_k^(-deltaEb) (Wang and Tsiatis's family: `deltaEb` 0 is Pocock's, 0.5
 * O'Brien and Fleming's), with C such that the probability of crossing it under the null hypothesis is `sigLevel`
 * (both sides for `"two.sided"`). With `deltaFb`, a non-binding futility boundary θ sqrt(t_k) − C_f t_k^(-deltaFb)
 * (Pampallona and Tsiatis), meeting the efficacy boundary at the last look, is added (on Z itself, also two-sided: a
 * statistic below a positive bound stops, however far below 0, as clinfun; on |Z| before 1.35.1); it does not change
 * the efficacy boundary. The drift θ (the mean of the last statistic under the alternative) gives `power` for
 * crossing the upper boundary while continuing between the boundaries, and the total sample size of both arms is
 * θ² sd² (1 + 1/r)(1 + r)/delta². The crossing probabilities are computed by recursive numerical integration (to about
 * 1e-10) and the roots to 1e-13; clinfun's roots have a tolerance of about 1e-4 (its values differ from these by up to
 * 4e-4) and, from three looks, its randomised pmvnorm (tolerance 1e-5) makes them vary between runs in the fourth
 * digit (relative differences up to 5e-3 with three or four looks at a level of 0.01). Two-sided, a futility bound at or
 * below 0 never stops and is shown as -Infinity, as clinfun.
 *
 * @param ifrac The information fractions of the looks, increasing in (0, 1], the last 1 (`[1]`: a fixed design).
 * @param delta The difference of the means under the alternative, not 0.
 * @param options See {@link GsdesignNormalOptions}.
 * @returns See {@link GsdesignResult}.
 * @throws TypeError if `ifrac` is not an array; RangeError for information fractions that do not increase to 1, a
 *   `delta` of 0, or an invalid option.
 *
 * @example
 * ```ts
 * const d = gsdesignNormal([0.5, 1], 0.5);
 * d.efficacyBoundary; // [2.796509681287692, 1.9774309592923576] (clinfun: 1.97743278, its root tolerance)
 * d.sampleSize;       // 126.55988983372674
 * ```
 *
 * @category Effect sizes and power
 */
export declare function gsdesignNormal(ifrac: readonly number[], delta: number, options?: GsdesignNormalOptions): GsdesignResult;
/**
 * Group sequential design for comparing two proportions, as {@link gsdesignNormal} with the variance of the difference
 * of the proportions. Equivalent to `clinfun::gsdesign.binomial()` in R.
 *
 * The control arm's size is θ² v/(pE − pC)² with v = pC(1 − pC) + pE(1 − pE)/r, or p̄(1 − p̄)(1 + 1/r) with the pooled
 * p̄ = (pC + r pE)/(1 + r) (`pooledVariance`); with `CPS` it is corrected as Casagrande, Pike and Smith (Fleiss, Tytun
 * and Ury for r ≠ 1), n/4 (1 + sqrt(1 + 2(r + 1)/(r n |pE − pC|)))². The total of both arms is (1 + r) times it.
 *
 * @param ifrac The information fractions of the looks, increasing in (0, 1], the last 1.
 * @param pC The probability of success of the control (standard) therapy, in (0, 1).
 * @param pE The probability of success of the experimental therapy, in (0, 1), not pC.
 * @param options See {@link GsdesignBinomialOptions}.
 * @returns See {@link GsdesignResult}.
 * @throws TypeError if `ifrac` is not an array; RangeError for information fractions that do not increase to 1,
 *   probabilities outside (0, 1) or equal, or an invalid option.
 *
 * @example
 * ```ts
 * gsdesignBinomial([0.5, 1], 0.3, 0.5).sampleSize; // 201.43339963489768
 * ```
 *
 * @category Effect sizes and power
 */
export declare function gsdesignBinomial(ifrac: readonly number[], pC: number, pE: number, options?: GsdesignBinomialOptions): GsdesignResult;
/**
 * Group sequential design for comparing two survival curves by the log-rank test, as {@link gsdesignNormal} with
 * Schoenfeld's number of events (1 + r)² θ²/(r log(HR)²). Equivalent to `clinfun::gsdesign.survival()` in R.
 *
 * @param ifrac The information fractions (fractions of the events) of the looks, increasing in (0, 1], the last 1.
 * @param hazRatio The hazard ratio under the alternative, positive and not 1.
 * @param options See {@link GsdesignOptions}.
 * @returns See {@link GsdesignResult}.
 * @throws TypeError if `ifrac` is not an array; RangeError for information fractions that do not increase to 1, a
 *   hazard ratio that is not positive or is 1, or an invalid option.
 *
 * @example
 * ```ts
 * gsdesignSurvival([0.5, 1], 1.5).numEvents; // 192.45496607049165
 * ```
 *
 * @category Effect sizes and power
 */
export declare function gsdesignSurvival(ifrac: readonly number[], hazRatio: number, options?: GsdesignOptions): GsdesignResult;
