import { type LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Family used for the penalized generalized linear model.
 * @category Regression
 */
export type GlmnetFamily = "gaussian" | "binomial" | "poisson" | "multinomial";
/**
 * Multinomial penalty structure.
 * @category Regression
 */
export type GlmnetMultiType = "ungrouped" | "grouped";
/**
 * Scale or coefficient selection returned by a penalized-model prediction.
 * @category Regression
 */
export type GlmnetPredictType = "link" | "response" | "class" | "nonzero";
/**
 * Options for {@link glmnet}.
 * @category Regression
 */
export interface GlmnetOptions {
    /** Response distribution used for the penalized fit. */
    family?: GlmnetFamily;
    /**
     * The values of `y` in order, as R's `glmnet(x, factor(y, levels = ...))` (values matched by their text, so `1` and
     * `"1"` are one value; the empty string is missing, an error as any missing `y`): binomial `{ y: [<0 value>, <1
     * value>] }` (exactly two), multinomial `{ y: [...] }` the order of the classes (that of `classes`, the
     * coefficients and the predictions). Any value not listed is an error. Without it, the classes are sorted (numbers
     * in numeric order).
     */
    levels?: LevelsOption;
    /** Penalty structure used for a multinomial fit. */
    typeMultinomial?: GlmnetMultiType;
    /** Elastic-net mixing parameter between ridge and lasso penalties. */
    alpha?: number;
    /** Penalty values defining the fitted regularization path (fitted in decreasing order, as R sorts them). */
    lambda?: readonly number[];
    /** Requested number of penalty values in the automatic path. */
    nlambda?: number;
    /** Ratio of the final to initial penalty in the automatic path. */
    lambdaMinRatio?: number;
    /**
     * Whether predictor columns are standardized before fitting: each divided by its weighted standard deviation about
     * its weighted mean, also without an intercept (where the columns are not centered), as R.
     */
    standardize?: boolean;
    /** Whether an unpenalized intercept is included. */
    intercept?: boolean;
    /** Nonnegative prior observation weights. */
    weights?: readonly number[];
    /** Known contribution to the linear predictor. */
    offset?: readonly number[];
    /** Nonnegative coefficient-specific penalty multipliers (`Infinity` excludes the variable: its coefficient is 0, as R). */
    penaltyFactor?: readonly number[];
    /** Lower bounds imposed on coefficient values (each at most 0: R's error "Lower limits should be non-positive"). */
    lowerLimits?: number | readonly number[];
    /** Upper bounds imposed on coefficient values (each at least 0: R's error "Upper limits should be non-negative"). */
    upperLimits?: number | readonly number[];
    /**
     * Maximum number of active coefficients: an automatic path (no `lambda` given) ends after the first lambda, from the
     * 5th on (as R's mnlam), with more nonzero coefficients; a path of given lambdas is not ended by it (as R).
     */
    dfmax?: number;
    /**
     * Maximum number of ever-active coefficients: the path ends before the lambda where more coefficients have been
     * nonzero, with R's warning ("... exceeds pmax=... at ...th lambda value; solutions for larger lambdas returned"); an
     * error when that is the first lambda (R returns an empty model).
     */
    pmax?: number;
    /** Minimum fractional deviance improvement used for path stopping (from the 5th lambda on, as R's mnlam). */
    fdev?: number;
    /** Maximum fraction of null deviance explained before path stopping (from the 5th lambda on, as R's mnlam). */
    devmax?: number;
    /**
     * Maximum number of coordinate-descent passes over the data per penalty value (default 100000; R's glmnet counts
     * them over the whole path).
     */
    maxit?: number;
    /** Convergence tolerance for the penalized optimization. */
    thresh?: number;
}
/**
 * Result of a scalar-family {@link glmnet} fit.
 * @category Regression
 */
export interface GlmnetScalarResult extends DataUsageResult {
    /** Response distribution used for the penalized fit. */
    family: "gaussian" | "binomial" | "poisson";
    /** Elastic-net mixing parameter between ridge and lasso penalties. */
    alpha: number;
    /** Decreasing penalty values defining the fitted regularization path. */
    lambda: number[];
    /** Intercept estimates for each penalty value. */
    a0: number[];
    /** Predictor coefficient estimates for each penalty value. */
    beta: number[][];
    /** Number of nonzero predictor coefficients at each penalty value. */
    df: number[];
    /** Fraction of null deviance explained at each penalty value. */
    devRatio: number[];
    /** Null-model deviance for the fitted family, with the weights as given (as R's `nulldev`). */
    nullDev: number;
    /** Total number of coordinate-descent passes. */
    npasses: number;
    /** Whether each penalty value met the convergence criterion. */
    converged: boolean[];
    /** Maximum Karush-Kuhn-Tucker residual at each penalty value. */
    kktResidual: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): glmnet's warning on a binomial or
     * multinomial class with fewer than 8 observations. R's warning on a lambda whose fit did not converge (R then
     * returns the path up to it) is not given: rStats.js keeps the whole path and marks each lambda in `converged`.
     */
    warnings: string[];
    /** Design, response, and preprocessing information retained by the fit. */
    model: {
        /** Original predictor matrix used by the fit. */
        x: number[][];
        /** Response values used by the fit. */
        y: number[];
        /** Nonnegative prior observation weights. */
        weights: number[];
        /** Known contribution to the linear predictor. */
        offset: number[];
        /** Predictor means used for standardization. */
        xMean: number[];
        /** Predictor scales used for standardization. */
        xScale: number[];
        /** Whether an unpenalized intercept is included. */
        intercept: boolean;
        /** Number of predictor columns. */
        columns: number;
    };
}
/**
 * Result of a multinomial {@link glmnet} fit.
 * @category Regression
 */
export interface GlmnetMultinomialResult extends DataUsageResult {
    /** Response distribution used for the penalized fit. */
    family: "multinomial";
    /** Elastic-net mixing parameter between ridge and lasso penalties. */
    alpha: number;
    /** Decreasing penalty values defining the fitted regularization path. */
    lambda: number[];
    /** Intercept estimates for each penalty value. */
    a0: number[][];
    /** Predictor coefficient estimates for each penalty value. */
    beta: Record<string, number[][]>;
    /** Class-specific degrees of freedom at each penalty value. */
    dfmat: number[][];
    /** Fraction of null deviance explained at each penalty value. */
    devRatio: number[];
    /** Null-model deviance, with the weights as given (as R's `nulldev`). */
    nullDev: number;
    /** Total number of coordinate-descent passes. */
    npasses: number;
    /** Whether each penalty value met the convergence criterion. */
    converged: boolean[];
    /** Maximum Karush-Kuhn-Tucker residual at each penalty value. */
    kktResidual: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): glmnet's warning on a binomial or
     * multinomial class with fewer than 8 observations. R's warning on a lambda whose fit did not converge (R then
     * returns the path up to it) is not given: rStats.js keeps the whole path and marks each lambda in `converged`.
     */
    warnings: string[];
    /** Design, response, and preprocessing information retained by the fit. */
    model: {
        /** Original predictor matrix used by the fit. */
        x: number[][];
        /** Response values used by the fit. */
        y: string[];
        /** Nonnegative prior observation weights. */
        weights: number[];
        /** Known contribution to the linear predictor. */
        offset: number[];
        /** Predictor means used for standardization. */
        xMean: number[];
        /** Predictor scales used for standardization. */
        xScale: number[];
        /** Whether an unpenalized intercept is included. */
        intercept: boolean;
        /** Number of predictor columns. */
        columns: number;
        /** Class labels represented by the multinomial response. */
        classes: string[];
        /** Penalty structure used for a multinomial fit. */
        typeMultinomial: GlmnetMultiType;
    };
}
/**
 * Union of scalar-family and multinomial regularization paths.
 * @category Regression
 */
export type GlmnetResult = GlmnetScalarResult | GlmnetMultinomialResult;
/**
 * Options for {@link glmnetPredict}.
 * @category Regression
 */
export interface GlmnetPredictOptions {
    /** Penalty value or values at which coefficients or predictions are requested. */
    s?: number | readonly number[];
    /** Prediction scale or output representation. */
    type?: GlmnetPredictType;
    /** Known contribution to the linear predictor. */
    offset?: readonly number[];
}
/**
 * Options for {@link cvGlmnet}; fold assignments are required.
 * @category Regression
 */
export interface CvGlmnetOptions extends GlmnetOptions {
    /** Fixed fold assignment for deterministic cross-validation. */
    foldid: readonly number[];
    /**
     * Loss or performance measure evaluated on held-out folds. One the family has not is replaced, with R's warning:
     * "class" and "auc" by "mse" for gaussian and by "deviance" for poisson, "auc" by "deviance" for multinomial. The
     * multinomial "mse" and "mae" are summed over the classes, as R; the binomial ones likewise over the two classes
     * (twice the response's).
     */
    typeMeasure?: "deviance" | "mse" | "mae" | "class" | "auc";
    /** Whether fold-level scores are summarized before the cross-validation mean and standard error. */
    grouped?: boolean;
    /** Whether held-out predictions are retained. */
    keep?: boolean;
}
/**
 * Cross-validation summary returned by {@link cvGlmnet}.
 * @category Regression
 */
export interface CvGlmnetResult extends DataUsageResult {
    /** Full-data penalized fit associated with cross-validation. */
    fit: GlmnetResult;
    /**
     * The full fit's penalty values, the whole path (as R): each fold's fit is taken at them, past the end of the fold's
     * own path at its last lambda.
     */
    lambda: number[];
    /**
     * Mean cross-validated loss at each penalty value, weighted by the observation weights (grouped: the folds' weighted
     * means weighted by the folds' sums of weights), as R; a fold's AUC counts each pair with the product of its weights, and the folds are combined the same way.
     */
    cvm: number[];
    /**
     * Estimated standard error of the cross-validated loss: the square root of the weighted mean of the squared
     * deviations from `cvm` over n - 1 (grouped: over the number of folds - 1), as R.
     */
    cvsd: number[];
    /** Upper one-standard-error bound for the cross-validated loss. */
    cvup: number[];
    /** Lower one-standard-error bound for the cross-validated loss. */
    cvlo: number[];
    /**
     * Number of nonzero coefficients at each penalty value. Multinomial, as R: ungrouped, the median over the classes of
     * their counts; grouped, the number of rows of the coefficient matrix nonzero in some class, the intercepts' among them.
     */
    nzero: number[];
    /** Penalty value minimizing the mean cross-validated loss. */
    lambdaMin: number;
    /** Largest penalty within one standard error of the minimum loss. */
    lambda1se: number;
    /** Fixed fold assignment for deterministic cross-validation. */
    foldid: number[];
    /** Name of the cross-validation measure used. */
    name?: string;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit, the replacement of
     * a measure the family has not (`typeMeasure`), those of the folds' fits (a class of fewer than 8 observations),
     * then cv.glmnet's: the change of `typeMeasure` from "auc" to
     * "deviance" when the folds have fewer than 10 observations on average, and `grouped` set to false when they have
     * fewer than 3. With a mean of 10 or more, a fold under 10 observations or with one class also changes "auc" to
     * "deviance" (`name` says so), without a warning; R computes the AUC there.
     */
    warnings: string[];
    /** Held-out predictions retained when keep is enabled. */
    fitPreval?: number[][] | number[][][];
}
/**
 * Fit a penalized generalized linear model path. Equivalent to R's `glmnet::glmnet()`.
 *
 * @param x Predictor matrix, with one observation per row.
 * @param y Numeric response for the Gaussian, binomial, or Poisson family.
 * @param options See {@link GlmnetOptions}; the overload constrains the response family.
 * @category Regression
 */
export declare function glmnet(x: readonly (readonly number[])[], y: readonly number[], options?: GlmnetOptions & {
    family?: "gaussian" | "binomial" | "poisson";
}): GlmnetScalarResult;
/**
 * Fit a penalized generalized linear model with a binomial response.
 * @param x Predictor matrix, with one observation per row.
 * @param y Binary response values or class labels.
 * @param options See {@link GlmnetOptions}; `family` is fixed to `"binomial"`.
 */
export declare function glmnet(x: readonly (readonly number[])[], y: readonly (string | number | boolean | null)[], options: GlmnetOptions & {
    family: "binomial";
}): GlmnetScalarResult;
/**
 * Fit a penalized generalized linear model with a multinomial response.
 * @param x Predictor matrix, with one observation per row.
 * @param y Response class labels.
 * @param options See {@link GlmnetOptions}; `family` is fixed to `"multinomial"`.
 */
export declare function glmnet(x: readonly (readonly number[])[], y: readonly (string | number | boolean | null)[], options: GlmnetOptions & {
    family: "multinomial";
}): GlmnetMultinomialResult;
/** Extract coefficients at selected penalty values. Equivalent to R's `coef.glmnet()`.
 *
 * @param fit Fitted penalized model returned by {@link glmnet}.
 * @param s Positive penalty value(s) at which to extract coefficients; omitted to use the fitted lambda sequence.
 * @category Regression
 */
export declare function glmnetCoef(fit: GlmnetScalarResult, s?: number | readonly number[]): number[][];
/**
 * Extract coefficients for each class of a multinomial penalized model.
 * @param fit Fitted multinomial model returned by {@link glmnet}.
 * @param s Positive penalty value(s) at which to extract coefficients; omitted to use the fitted lambda sequence.
 */
export declare function glmnetCoef(fit: GlmnetMultinomialResult, s?: number | readonly number[]): Record<string, number[][]>;
/** Predict from a penalized generalized linear model. Equivalent to R's `predict.glmnet()`.
 *
 * @param fit Fitted penalized model returned by {@link glmnet}.
 * @param newx Predictor matrix for the new observations, with one row per observation.
 * @param options See {@link GlmnetPredictOptions}; selects the penalty value and prediction type.
 * @throws RangeError when the fit used a nonzero offset and `offset` is not given for the rows of `newx` (R's
 *   `newoffset`).
 * @category Regression
 */
export declare function glmnetPredict(fit: GlmnetScalarResult, newx: readonly (readonly number[])[], options?: GlmnetPredictOptions): number[][];
/**
 * Predict class labels from a multinomial penalized model.
 * @param fit Fitted multinomial model returned by {@link glmnet}.
 * @param newx Predictor matrix for the new observations, with one row per observation.
 * @param options See {@link GlmnetPredictOptions}; `type` is `"class"`.
 */
export declare function glmnetPredict(fit: GlmnetMultinomialResult, newx: readonly (readonly number[])[], options: GlmnetPredictOptions & {
    type: "class";
}): string[][];
/**
 * Predict links, responses, or nonzero coefficients for a multinomial penalized model.
 * @param fit Fitted multinomial model returned by {@link glmnet}.
 * @param newx Predictor matrix for the new observations, with one row per observation.
 * @param options See {@link GlmnetPredictOptions}; `type` selects the returned values.
 */
export declare function glmnetPredict(fit: GlmnetMultinomialResult, newx: readonly (readonly number[])[], options?: GlmnetPredictOptions & {
    type?: "link" | "response" | "nonzero";
}): number[][][];
/** Cross-validate a penalized generalized linear model. Equivalent to R's `cv.glmnet()`.
 *
 * @param x Predictor matrix, with one observation per row.
 * @param y Numeric response values.
 * @param options See {@link CvGlmnetOptions}; supplies the family and cross-validation settings.
 * @category Regression
 */
export declare function cvGlmnet(x: readonly (readonly number[])[], y: readonly number[], options: CvGlmnetOptions): CvGlmnetResult;
/**
 * Cross-validate a penalized generalized linear model with a categorical response.
 * @param x Predictor matrix, with one observation per row.
 * @param y Binary or multinomial response labels.
 * @param options See {@link CvGlmnetOptions}; `family` must be `"binomial"` or `"multinomial"`.
 */
export declare function cvGlmnet(x: readonly (readonly number[])[], y: readonly (string | number | boolean | null)[], options: CvGlmnetOptions & {
    family: "binomial" | "multinomial";
}): CvGlmnetResult;
