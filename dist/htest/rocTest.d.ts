import { type AucOptions, type AucSpec, type RocDirection, type RocResponseValue, type RocResult } from "./roc.js";
import { type Alternative, type HTest, type Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The placements of the cases (V10, in the order of the cases) and of the controls (V01) as their integer numerators:
 * V10 = k10/(2n) and V01 = k01/(2m), for n controls and m cases
 */
export declare function placements(curve: RocResult): {
    k10: number[];
    k01: number[];
};
/**
 * S = var(V10)/m + var(V01)/n from the variances of the integer numerators, divided by (2n)^2 and (2m)^2: the
 * placements as rounded doubles near 1 carried an absolute error that was large against their deviations for a
 * near-perfect curve (S of 5e-21 came out with 1.3e-11 relative error)
 */
export declare function delongS(k10: readonly number[], k01: readonly number[], n: number, m: number): number;
/** DeLong's variance of the AUC, S = var(V10)/m + var(V01)/n */
export declare function delongVariance(curve: RocResult): number;
/** Whether the curve is perfect (AUC 1: a point with sensitivity and specificity 1) */
export declare const isPerfect: (curve: RocResult) => boolean;
/** At least two observations in each class, for DeLong's variance and the stratified bootstrap */
export declare function requireTwoPerClass(curve: RocResult, what: string): void;
export declare function checkBootN(bootN: number): void;
/** R's sample(x, replace = TRUE) of a vector of length > 1: x[i] for size draws of R_unif_index(length) */
export declare function resample<T>(x: readonly T[]): T[];
/** The observations of a curve in their order: values and classes (c(controls, cases) without its data) */
export declare function observations(curve: RocResult): {
    values: number[];
    isCase: boolean[];
};
/** The controls and cases of a non-stratified resample of the observations (undefined when a class is empty) */
export declare function resampledClasses(values: readonly number[], isCase: readonly boolean[], idx: readonly number[]): {
    controls: number[];
    cases: number[];
} | undefined;
/** auc's options of a specification */
export declare const aucOptionsOf: (spec: AucSpec) => AucOptions;
/** N draws of R_unif_index(N) (R's sample(1:N, replace = TRUE), 0-based) */
export declare function drawIndices(n: number): number[];
/**
 * Options for {@link ciAuc}.
 *
 * @category Hypothesis tests
 */
export interface CiAucOptions {
    /** Confidence level, in [0, 1]. Default `0.95`. */
    confLevel?: number;
    /** `"delong"` (default) or `"bootstrap"`; abbreviations are accepted. */
    method?: "delong" | "bootstrap" | (string & {});
    /** Number of bootstrap replicates. Default `2000`. */
    bootN?: number;
    /** Resample the controls and the cases separately (default `true`), or all observations together. */
    bootStratified?: boolean;
    /**
     * The limits of a partial AUC, as {@link auc}'s `partialAuc` (pROC's AUC specification of the curve): its interval
     * by the bootstrap (the default method then; DeLong's is an error, as pROC).
     */
    partialAuc?: readonly number[];
    /** The axis of `partialAuc`: `"specificity"` (default) or `"sensitivity"`. */
    focus?: "specificity" | "sensitivity" | (string & {});
    /** McClish's standardisation of the partial AUC (pROC's `partial.auc.correct`). Default `false`. */
    correct?: boolean;
}
/**
 * Result of {@link ciAuc}.
 *
 * @category Hypothesis tests
 */
export interface CiAucResult extends DataUsageResult {
    /** The AUC: DeLong's θ (the mean of the placements), or the curve's (partial) AUC for the bootstrap. */
    estimate: number;
    /** The median of the bootstrap AUCs (the middle value of pROC's triple for the bootstrap), or `null` for DeLong's. */
    median: number | null;
    /** The interval `[lower, upper]`. */
    confInt: [number, number];
    /** The confidence level. */
    confLevel: number;
    /** The method, in full. */
    method: "delong" | "bootstrap";
    /** DeLong's variance of the AUC (pROC's `var(roc)`), or the variance of the bootstrap AUCs. */
    variance: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Confidence interval of the area under a ROC curve, by DeLong's method or the bootstrap. Equivalent to
 * `pROC::ci.auc()` in R.
 *
 * DeLong's interval is θ ∓ z√S (DeLong, DeLong and Clarke-Pearson 1988), clipped to [0, 1]; it needs at least two
 * controls and two cases (pROC: NA). The bootstrap draws R's random stream as pROC does (`setSeed` gives R's values):
 * `bootN` resamples of the controls then the cases (stratified, at least two of each) or of all observations, and
 * the type-7 quantiles α/2 and 1 − α/2 of their AUCs. A non-stratified resample without cases or without controls is
 * dropped with pROC's warning (pROC stops at one without controls).
 *
 * @param curve A curve from {@link roc}.
 * @param options See {@link CiAucOptions}.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] });
 * ciAuc(r).confInt; // [0.5272205221855736, 1]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function ciAuc(curve: RocResult, options?: CiAucOptions): CiAucResult;
/**
 * Options for {@link rocTest}.
 *
 * @category Hypothesis tests
 */
export interface RocTestOptions {
    /**
     * `"delong"` (default), `"bootstrap"` (the default with a partial AUC), `"venkatraman"` (the permutation test of
     * the whole curves, two-sided only), `"specificity"` (the sensitivities at a specificity) or `"sensitivity"` (the
     * specificities at a sensitivity), both by the bootstrap (Pepe et al. 2009); abbreviations are accepted.
     */
    method?: "delong" | "bootstrap" | "venkatraman" | "specificity" | "sensitivity" | (string & {});
    /** The specificity, in [0, 1], of `method` `"specificity"`. */
    specificity?: number;
    /** The sensitivity, in [0, 1], of `method` `"sensitivity"`. */
    sensitivity?: number;
    /** The limits of a partial AUC, as {@link auc}'s `partialAuc`, for both curves (bootstrap only, as pROC). */
    partialAuc?: readonly number[];
    /** The axis of `partialAuc`: `"specificity"` (default) or `"sensitivity"`. */
    focus?: "specificity" | "sensitivity" | (string & {});
    /** McClish's standardisation of the partial AUC. Default `false`. */
    correct?: boolean;
    /** The alternative for the difference AUC₁ − AUC₂. Default `"two.sided"`. */
    alternative?: Alternative | (string & {});
    /**
     * Whether the curves are paired (on the same observations). Default: paired when both come from the same response
     * (as pROC). `true` for curves that are not is an error; `false` for curves that are gives pROC's warning.
     */
    paired?: boolean;
    /** Confidence level of the interval of the paired DeLong test, in [0, 1]. Default `0.95`. */
    confLevel?: number;
    /** Number of bootstrap replicates (Venkatraman's test: of permutations). Default `2000`. */
    bootN?: number;
    /** Resample the controls and the cases separately (default `true`), or all observations together. */
    bootStratified?: boolean;
    /** With a response and two predictors: the control and case levels (see {@link RocOptions}). */
    levels?: readonly RocResponseValue[];
    /** With a response and two predictors: the direction of both curves (see {@link RocOptions}). */
    direction?: "auto" | RocDirection;
}
/**
 * Result of {@link rocTest}.
 *
 * @category Hypothesis tests
 */
export interface RocTestResult extends HTest {
    /** The AUCs of the two curves. */
    estimate: [number, number];
    /** `"AUC of roc1"` and `"AUC of roc2"`. */
    estimateNames: [string, string];
    /** The first curve compared (when paired, rebuilt on the observations where neither predictor is missing). */
    roc1: RocResult;
    /** The second curve compared (when paired, rebuilt as `roc1`). */
    roc2: RocResult;
    /** For the bootstrap: whether it was stratified. */
    bootStratified?: boolean;
}
/** Whether a value is a curve made by roc() */
export declare const isCurve: (v: unknown) => v is RocResult;
/**
 * The paired versions of two curves (pROC's pairing): as they are when their responses after the removals are
 * identical (and, for identical original responses, the same rows were kept), rebuilt on the observations where
 * neither predictor nor the response is missing when their original responses are; undefined when they are not paired
 */
export declare function pairedCurves(r1: RocResult, r2: RocResult): [RocResult, RocResult] | undefined;
/**
 * Tests the difference of the areas under two ROC curves, by DeLong's method or the bootstrap, or the difference of
 * the curves by Venkatraman's permutation test. Equivalent to
 * `pROC::roc.test()` in R.
 *
 * Curves from the same response are paired, as pROC pairs them (identical responses; where a predictor is missing,
 * both curves are rebuilt on the observations where neither is). Paired DeLong: Z = (θ₁ − θ₂)/σ with σ² from the
 * placements' covariances (DeLong, DeLong and Clarke-Pearson 1988), Z = 0 when both are 0, and the interval θ₁ − θ₂ ∓
 * zσ. Unpaired DeLong: D = (θ₁ − θ₂)/√(S₁ + S₂) on pROC's Welch-Satterthwaite degrees of freedom (when both variances
 * are 0, D = 0 with p-value 1 if the AUCs are equal, and the degrees of freedom are NaN). Bootstrap: D = (AUC₁ −
 * AUC₂)/sd of the resampled differences, with R's random stream. Venkatraman's tests compare the whole curves
 * (Venkatraman and Begg 1996 for paired curves: E = Σ_k |errors of predictor 2 − errors of predictor 1| at every rank
 * cut; Venkatraman 2000 for unpaired ones: the area between the curves of misclassification rates), with `bootN`
 * permutations drawn as pROC draws them (statistic E, p-value the share of permutations with E* ≥ E; the estimate
 * stays the AUCs). The unpaired test pools the proportion of cases as (m₁ + m₂)/(N₁ + N₂) (pROC: (m₁ + m₂)/(2 N₁)).
 * With tied values the cuts are those between the distinct values of each predictor, with straight lines between them,
 * so that the result does not depend on the order of the rows (pROC ranks tied values in the order of the rows: with
 * the controls listed before the cases its E and p-value then differ from those of the same rows in another order).
 * DeLong's method needs at least two controls and two
 * cases in each curve, as does the stratified bootstrap. The method is DeLong's unless given (pROC switches to the
 * bootstrap silently for curves of different directions; here DeLong's test gives pROC's warning).
 *
 * `dataUsage` of two curves given as fits: the counts of each curve are its part (`parts["1"]` and `parts["2"]`, each
 * with its own `controls` and `cases`), as for every comparison of fits; the top level repeats the first curve's
 * counts, so that its `dropped` indices are those of the first curve's observations.
 *
 * @param roc1 The first curve, from {@link roc}.
 * @param roc2 The second curve.
 * @param options See {@link RocTestOptions}.
 *
 * @example
 * ```ts
 * const y = [0, 0, 0, 0, 1, 1, 1, 1];
 * const t = rocTest(roc(y, [1, 2, 3, 5, 4, 6, 7, 8]), roc(y, [2, 1, 5, 4, 3, 7, 6, 8]));
 * t.estimate;   // [0.9375, 0.875]
 * t.statistic;  // 0.7071067811865475
 * ```
 *
 * @category Hypothesis tests
 */
export declare function rocTest(roc1: RocResult, roc2: RocResult, options?: RocTestOptions): RocTestResult;
/**
 * Tests the difference of the areas under the ROC curves of two predictors of the same response (paired);
 * observations with a missing response or predictor are dropped from both.
 *
 * @param response The outcome (see {@link roc}).
 * @param predictor1 The first predictor.
 * @param predictor2 The second predictor.
 * @param options See {@link RocTestOptions}.
 */
export declare function rocTest(response: readonly RocResponseValue[] | Float64Array, predictor1: Sample, predictor2: Sample, options?: RocTestOptions): RocTestResult;
