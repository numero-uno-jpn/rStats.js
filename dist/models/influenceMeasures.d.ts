import type { LmResult } from "./lm.js";
import { type GlmResult } from "./glm.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Result of {@link lmInfluence} and {@link glmInfluence}: R's `lm.influence()`, one entry per row of non-zero weight.
 *
 * @category Linear models and ANOVA
 */
export interface LmInfluence extends DataUsageResult {
    /** The leverages (R's `hat`). */
    hat: number[];
    /**
     * The change of the coefficients when each row is left out (R's `coefficients`, the same as `dfbeta`): one row per
     * observation, one column per coefficient that is not aliased (see `names`).
     */
    coefficients: number[][];
    /** The names of the coefficients, in the order of the columns. */
    names: string[];
    /** The residual standard error of the fit without each row (R's `sigma`). */
    sigma: number[];
    /** The weighted residuals (R's `wt.res`; for glm, the working residuals times the square roots of the weights). */
    wtRes: number[];
}
/**
 * The basic quantities of the influence diagnostics of a linear model: the leverages, the change of the coefficients
 * when each row is left out, the residual standard error without each row and the weighted residuals, one entry per
 * row of non-zero weight. Equivalent to R's `lm.influence()` and `influence()`. For an `lm` fit; with one residual
 * degree of freedom `sigma` is NaN.
 *
 * @example
 * ```ts
 * const inf = lmInfluence(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * inf.coefficients[4]; // the change of the intercept and the slope without the last point
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmInfluence(fit: LmResult): LmInfluence;
/** lmInfluence without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmInfluenceRows(fit: LmResult): LmInfluence;
/**
 * The change of each coefficient when each row is left out (one row per observation of non-zero weight, one column per
 * coefficient that is not aliased). Equivalent to R's `dfbeta()`. For an `lm` fit.
 *
 * @example
 * ```ts
 * lmDfbeta(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmDfbeta(fit: LmResult): number[][];
/** lmDfbeta without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmDfbetaRows(fit: LmResult): number[][];
/**
 * The change of each coefficient when each row is left out, in units of its standard error from the fit without that
 * row. Equivalent to R's `dfbetas()`. For an `lm` fit; 0 for a row of leverage 1, NaN with one residual degree of
 * freedom.
 *
 * @example
 * ```ts
 * lmDfbetas(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmDfbetas(fit: LmResult): number[][];
/** lmDfbetas without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmDfbetasRows(fit: LmResult): number[][];
/**
 * The change of each fitted value when its row is left out, in units of its standard error (DFFITS), one per row of
 * non-zero weight. Equivalent to R's `dffits()`. For an `lm` fit; NaN for a row of leverage 1 and with one residual
 * degree of freedom.
 *
 * @example
 * ```ts
 * lmDffits(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmDffits(fit: LmResult): number[];
/** lmDffits without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmDffitsRows(fit: LmResult): number[];
/**
 * The ratio of the determinants of the coefficients' covariance matrices without and with each row (COVRATIO), one per
 * row of non-zero weight. Equivalent to R's `covratio()`. For an `lm` fit; NaN for a row of leverage 1 and with one
 * residual degree of freedom.
 *
 * @example
 * ```ts
 * lmCovratio(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmCovratio(fit: LmResult): number[];
/** lmCovratio without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmCovratioRows(fit: LmResult): number[];
/**
 * Result of {@link lmInfluenceMeasures} and {@link glmInfluenceMeasures}: R's `influence.measures()`, one entry per
 * row of non-zero weight.
 *
 * @category Linear models and ANOVA
 */
export interface InfluenceMeasures extends DataUsageResult {
    /** dfbetas, one column per coefficient that is not aliased (R's `dfb.*` columns). */
    dfbetas: number[][];
    /** The names of the coefficients, in the order of the columns of `dfbetas`. */
    names: string[];
    /** DFFITS (R's `dffit`). */
    dffit: number[];
    /** COVRATIO (R's `cov.r`). */
    covRatio: number[];
    /** Cook's distances (R's `cook.d`). */
    cookD: number[];
    /** The leverages (R's `hat`). */
    hat: number[];
    /**
     * Which values are influential (R's `is.inf`), by R's rules: |dfbetas| > 1, |dffit| > 3 sqrt(p / (n - p)),
     * |1 - cov.r| > 3 p / (n - p), the F(p, n - p) distribution function at cook.d > 0.5, hat > 3 p / n. `null` where the
     * value is NaN (R: NA).
     */
    isInfluential: {
        /** Flags of `dfbetas`, one row per observation, columns as in `dfbetas`; `null` where the value is NaN. */
        dfbetas: (boolean | null)[][];
        /** Flags of `dffit`, one per observation; `null` where the value is NaN. */
        dffit: (boolean | null)[];
        /** Flags of `covRatio`, one per observation; `null` where the value is NaN. */
        covRatio: (boolean | null)[];
        /** Flags of `cookD`, one per observation; `null` where the value is NaN. */
        cookD: (boolean | null)[];
        /** Flags of `hat`, one per observation. */
        hat: boolean[];
    };
}
/**
 * The influence diagnostics of a linear model in one table: dfbetas, DFFITS, COVRATIO, Cook's distances and the
 * leverages, with R's flags of the influential values. Equivalent to R's `influence.measures()`. For an `lm` fit.
 *
 * @example
 * ```ts
 * const im = lmInfluenceMeasures(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * im.isInfluential.hat; // the last point's leverage is flagged
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmInfluenceMeasures(fit: LmResult): InfluenceMeasures;
/** lmInfluenceMeasures without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmInfluenceMeasuresRows(fit: LmResult): InfluenceMeasures;
/**
 * The basic quantities of the influence diagnostics of a generalized linear model (from its last weighted least
 * squares step): the leverages, the change of the coefficients when each row is left out, the residual standard error
 * without each row (from the weighted working residuals) and the weighted working residuals, one entry per row of
 * non-zero prior weight. Equivalent to R's `lm.influence()` and `influence()`. For a `glm` fit, with R 4.6's definitions.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmInfluence(fit).coefficients;
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmInfluence(fit: GlmResult): LmInfluence;
/** glmInfluence without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmInfluenceRows(fit: GlmResult): LmInfluence;
/**
 * The approximate change of each coefficient when each row is left out (one step of the weighted least squares), for
 * a `glm` fit. Equivalent to R's `dfbeta()`. As R 4.6, from the working residuals and weights.
 *
 * @example
 * ```ts
 * glmDfbeta(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmDfbeta(fit: GlmResult): number[][];
/** glmDfbeta without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmDfbetaRows(fit: GlmResult): number[][];
/**
 * dfbeta in units of the standard errors, for a `glm` fit. Equivalent to R's `dfbetas()`. As R 4.6: the standard error
 * without the row for an estimated dispersion, with the dispersion 1 for binomial and poisson.
 *
 * @example
 * ```ts
 * glmDfbetas(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmDfbetas(fit: GlmResult): number[][];
/** glmDfbetas without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmDfbetasRows(fit: GlmResult): number[][];
/**
 * DFFITS of a generalized linear model, from the weighted working residuals. Equivalent to R's `dffits()`. As R 4.6,
 * for a `glm` fit.
 *
 * @example
 * ```ts
 * glmDffits(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmDffits(fit: GlmResult): number[];
/** glmDffits without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmDffitsRows(fit: GlmResult): number[];
/**
 * COVRATIO of a generalized linear model, 1 / ((1 - h) ((d - 1 + t^2) / d)^p) with t the weighted working residual over
 * sigma(i) sqrt(1 - h) (sigma(i) 1 for binomial and poisson).
 * Equivalent to R's `covratio()`. As R 4.6, for a `glm` fit.
 *
 * @example
 * ```ts
 * glmCovratio(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmCovratio(fit: GlmResult): number[];
/** glmCovratio without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmCovratioRows(fit: GlmResult): number[];
/**
 * The studentized residuals of a generalized linear model: the Pearson residuals over sigma(i) sqrt(1 - h) (sigma(i)
 * from the fit's weighted working residuals without the row; 1 for binomial and poisson), one per row of non-zero
 * prior weight. Equivalent to R's `rstudent()`. As R 4.6, for a `glm` fit; NaN for a row of leverage 1.
 *
 * @example
 * ```ts
 * glmRstudent(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmRstudent(fit: GlmResult): number[];
/** glmRstudent without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmRstudentRows(fit: GlmResult): number[];
/**
 * The influence diagnostics of a generalized linear model in one table, with R's flags. Equivalent to R's
 * `influence.measures()`. As R 4.6, for a `glm` fit.
 *
 * @example
 * ```ts
 * const im = glmInfluenceMeasures(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * im.cookD;
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export declare function glmInfluenceMeasures(fit: GlmResult): InfluenceMeasures;
/** glmInfluenceMeasures without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmInfluenceMeasuresRows(fit: GlmResult): InfluenceMeasures;
