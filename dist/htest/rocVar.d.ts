import { type RocResult } from "./roc.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options of {@link varRoc} and {@link covRoc}.
 *
 * @category Hypothesis tests
 */
export interface VarRocOptions {
    /**
     * `"delong"` (default for a full AUC), `"bootstrap"` (default for a partial AUC) or `"obuchowski"` (binormal);
     * abbreviations are accepted.
     */
    method?: "delong" | "bootstrap" | "obuchowski" | (string & {});
    /** The limits of a partial AUC, as {@link auc}'s `partialAuc`. */
    partialAuc?: readonly number[];
    /** The axis of `partialAuc`: `"specificity"` (default) or `"sensitivity"`. */
    focus?: "specificity" | "sensitivity" | (string & {});
    /** McClish's standardisation of the partial AUC. Default `false`. */
    correct?: boolean;
    /** Number of bootstrap replicates. Default `2000`. */
    bootN?: number;
    /** Resample the controls and the cases separately (default `true`), or all observations together. */
    bootStratified?: boolean;
}
/**
 * Result of {@link varRoc} and {@link covRoc}.
 *
 * @category Hypothesis tests
 */
export interface VarRocResult extends DataUsageResult {
    /** The variance (or covariance) of the (partial) AUC. */
    value: number;
    /** The method, in full. */
    method: "delong" | "bootstrap" | "obuchowski";
    /** R's warnings and messages, each once. */
    warnings: string[];
}
/**
 * The binormal fit of a curve in Obuchowski and McClish's parameters, A = (difference of the means) / (sd of the cases)
 * and B = (sd of the controls) / (sd of the cases), from lm(qnorm(sp) ~ qnorm(se)): its intercept is A / B and its
 * slope -1 / B. pROC takes the intercept and minus the slope as A and B (the standard deviations exchanged), which
 * gives the same area but another variance
 */
export declare function binormalFit(curve: RocResult): {
    A: number;
    B: number;
};
/**
 * The derivatives f = ∂θ/∂A and g = ∂θ/∂B of the binormal (partial) area between t1 and t2 (on the axis of pROC's
 * parametrisation; the full area for 0 and 1): McClish (1989), with g as in pROC's help
 */
export declare function binormalFg(A: number, B: number, t1?: number, t2?: number): {
    f: number;
    g: number;
};
/**
 * Obuchowski and McClish's variance per case of a binormal area, equation 4: f^2 V(A) + g^2 V(B), without the
 * covariance term 2 f g Cov(A, B) of the delta method (equation 6), which the paper leaves out on purpose to make the
 * planned sample sizes conservative (pp. 1532, 1534), as pROC does. The term is negative for a full area, so this is
 * larger than the delta method's variance there; for a partial area it can be smaller (g > 0)
 */
export declare function obuchowskiV(A: number, B: number, R: number, fg: {
    f: number;
    g: number;
}): number;
/** Obuchowski and McClish's covariance per case of two binormal areas (Table 1, with the cross terms) */
export declare function obuchowskiC(p1: {
    A: number;
    B: number;
}, p2: {
    A: number;
    B: number;
}, rn: number, ra: number, R: number, fg1: {
    f: number;
    g: number;
}, fg2: {
    f: number;
    g: number;
}): number;
/**
 * The variance of the (partial) area under a ROC curve. Equivalent to `pROC::var()` in R. For a `roc` object it
 * is DeLong's (the default for a full AUC), the bootstrap's (the default for a partial AUC; R's random stream with
 * `setSeed`) or Obuchowski's binormal variance (the binormal fit of the curve and Obuchowski and McClish's equation 4, which
 * leaves out the covariance of A and B to make planned sample sizes conservative, as pROC does; so it differs
 * from {@link covRoc} of the curve with itself, larger for a full AUC, and for a partial AUC sometimes smaller;
 * meant for sample size and power; partial areas on the specificity axis only). For a corrected partial AUC
 * Obuchowski's variance is
 * scaled by the correction (pROC returns the uncorrected one).
 *
 * @param curve A curve from {@link roc}.
 * @param options See {@link VarRocOptions}.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] });
 * varRoc(r).value; // 0.017394179894179893
 * ```
 *
 * @category Hypothesis tests
 */
export declare function varRoc(curve: RocResult, options?: VarRocOptions): VarRocResult;
/**
 * The covariance of the (partial) areas under two paired ROC curves (on the same observations). Equivalent to
 * `pROC::cov()` in R. For two `roc` objects it is DeLong's (the covariance of the placements), the bootstrap's (roc.test's
 * paired draws) or Obuchowski's (the binormal fits of both curves and Pearson's correlations of the two predictors
 * within the controls and the cases, one predictor negated where the curves have opposite directions, so that the
 * result does not depend on the sign of a marker; pROC's changes sign there). Unpaired curves give 0 with pROC's message.
 *
 * @param roc1 A curve from {@link roc}.
 * @param roc2 A curve from {@link roc} on the same observations.
 * @param options See {@link VarRocOptions}.
 *
 * @example
 * ```ts
 * const resp = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1];
 * const r1 = roc(resp, [1, 2, 3, 4, 6, 3.5, 5, 7, 8, 9]);
 * const r2 = roc(resp, [2, 1, 4, 3, 5, 6, 4.5, 8, 9, 7]);
 * covRoc(r1, r2).value; // 0.0036000000000000008
 * ```
 *
 * @category Hypothesis tests
 */
export declare function covRoc(roc1: RocResult, roc2: RocResult, options?: VarRocOptions): VarRocResult;
/**
 * Options of {@link powerRocTest}. Leave out (or set to `null`) the one quantity to compute: `power` (computed when
 * not given), the sizes (`ncases`/`ncontrols`, computed when `power` is given), `sigLevel: null`, or (one curve)
 * `auc`.
 *
 * @category Hypothesis tests
 */
export interface PowerRocTestOptions {
    /** The expected AUC (one curve without a roc object). */
    auc?: number;
    /** Number of controls. With only one of the sizes, the other follows from `kappa`. */
    ncontrols?: number;
    /** Number of cases. */
    ncases?: number;
    /** Significance level. Default `0.05`; `null` to compute it. */
    sigLevel?: number | null;
    /** Power. Leave out to compute it. */
    power?: number | null;
    /**
     * The ratio of controls to cases, for the sample size. Default `1` (one curve and parameter lists), or the ratio
     * of the first curve.
     */
    kappa?: number;
    /** `"two.sided"` (default) or `"one.sided"`. */
    alternative?: "two.sided" | "one.sided" | (string & {});
    /** Two curves: the variance method (see {@link varRoc}). */
    method?: "delong" | "bootstrap" | "obuchowski" | (string & {});
    /** Two curves: bootstrap replicates. Default `2000`. */
    bootN?: number;
    /** Two curves: stratified bootstrap. Default `true`. */
    bootStratified?: boolean;
    /** Two curves: the limits of a partial AUC (uncorrected only, as pROC). */
    partialAuc?: readonly number[];
    /** Two curves: the axis of `partialAuc`. */
    focus?: "specificity" | "sensitivity" | (string & {});
    /** Two curves: McClish's correction (an error, as pROC: the power is not defined for it). */
    correct?: boolean;
}
/**
 * The binormal parameters of two curves for {@link powerRocTest} (pROC's `parslist`): A and B of each curve, the
 * correlations of the two tests within the controls (`rn`) and the cases (`ra`), the difference `delta` of the areas,
 * and for partial areas the false positive rate limits `FPR11` (upper) and `FPR12` (lower) of curve 1, `FPR21` and
 * `FPR22` of curve 2 (all four or none).
 *
 * @category Hypothesis tests
 */
export interface BinormalPairParameters {
    /** Binormal A of curve 1. */
    A1: number;
    /** Binormal B of curve 1. */
    B1: number;
    /** Binormal A of curve 2. */
    A2: number;
    /** Binormal B of curve 2. */
    B2: number;
    /** Correlation of the two tests in the controls. */
    rn: number;
    /** Correlation of the two tests in the cases. */
    ra: number;
    /** The difference of the areas to detect. */
    delta: number;
    /** Upper false positive rate of curve 1's partial area. */
    FPR11?: number;
    /** Lower false positive rate of curve 1's partial area. */
    FPR12?: number;
    /** Upper false positive rate of curve 2's partial area. */
    FPR21?: number;
    /** Lower false positive rate of curve 2's partial area. */
    FPR22?: number;
}
/**
 * Result of {@link powerRocTest} (R's `power.htest`).
 *
 * @category Hypothesis tests
 */
export interface PowerRocTestResult {
    /** Number of cases. */
    ncases: number;
    /** Number of controls. */
    ncontrols: number;
    /** The AUC (one curve), or `null`. */
    auc: number | null;
    /** The AUC of the first curve (two roc objects), or `null`. */
    auc1: number | null;
    /** The AUC of the second curve (two roc objects), or `null`. */
    auc2: number | null;
    /** Significance level. */
    sigLevel: number;
    /** Power. */
    power: number;
    /** The alternative. */
    alternative: "two.sided" | "one.sided";
    /** "One ROC curve power calculation" or "Two ROC curves power calculation". */
    method: string;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Power and sample size of tests of the area under ROC curves. Equivalent to `pROC::power.roc.test()` in R. It has
 * pROC's three forms:
 * - one curve (options with `auc`, or a curve from {@link roc}: its full AUC and sizes): the test of the AUC against
 *   0.5 with Obuchowski et al. (2004)'s variance;
 * - two paired curves from {@link roc}: the test of their difference, the first curve the reference, with the
 *   variances and covariance of {@link varRoc}/{@link covRoc} (DeLong's by default, the bootstrap for partial AUCs:
 *   pROC stops there, contrary to its help) and the sizes of the curves paired as {@link rocTest} pairs them (where a
 *   predictor is missing, on the observations where neither is; pROC takes the curves as they are);
 * - two curves given by their binormal parameters ({@link BinormalPairParameters}): Obuchowski and McClish (1997).
 *
 * Exactly one of power, the sizes, `sigLevel` (`null`) and (one curve) `auc` is computed (`sigLevel: null` without the
 * sizes is an error, as pROC's). `auc` with a curve, and `ncases` or `ncontrols` with two curves, are errors (the
 * curves give them; pROC ignores them). A corrected partial AUC (`correct` with `partialAuc`) is refused for one or two
 * curves, as pROC; `correct` alone leaves the full AUCs. The AUC is solved to full
 * precision (R's uniroot stops at about 1e−4); a level outside (0, 1) is an error (R returns it), and so is a variance
 * of 0 under the alternative (an AUC of 0 or 1, where pROC returns NaN).
 *
 * @param options Power, sample sizes, significance level, target AUC, and variance/alternative settings for the requested calculation.
 *
 * @example
 * ```ts
 * powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25 }).power; // 0.9878518423092855
 * powerRocTest({ auc: 0.8, power: 0.9 }).ncases;                // 16.619199202101993
 * ```
 *
 * With two curves and `power`, a `kappa` other than the curves' ratio of controls to cases enters DeLong's variance of
 * full AUCs as S10 + S01 / kappa per case, of paired and of unpaired curves (pROC changes `ncontrols` only; so do the other methods here).
 *
 * @category Hypothesis tests
 */
export declare function powerRocTest(options: PowerRocTestOptions): PowerRocTestResult;
/**
 * One curve from {@link roc}: its AUC and sizes.
 *
 * @param curve ROC curve whose AUC and case/control sample sizes are used.
 * @param options Power, sample-size, significance-level, and variance settings for the calculation.
 */
export declare function powerRocTest(curve: RocResult, options?: PowerRocTestOptions): PowerRocTestResult;
/**
 * Two paired curves from {@link roc}.
 *
 * @param roc1 Reference ROC curve in the paired comparison.
 * @param roc2 Second ROC curve compared with the reference.
 * @param options Power, sample-size, significance-level, and variance settings for the comparison.
 */
export declare function powerRocTest(roc1: RocResult, roc2: RocResult, options?: PowerRocTestOptions): PowerRocTestResult;
/**
 * Two curves from their binormal parameters.
 *
 * @param parameters Binormal parameters defining the pair of ROC curves.
 * @param options Power, sample-size, significance-level, and variance settings for the comparison.
 */
export declare function powerRocTest(parameters: BinormalPairParameters, options: PowerRocTestOptions): PowerRocTestResult;
