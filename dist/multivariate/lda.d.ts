import { type VectorOrMatrix } from "../linalg/matrix.js";
import { type GroupLabel } from "../htest/groups.js";
import type { DataFrame } from "../models/modelFrame.js";
import { type NaActionOptions, type NaActionResult } from "../models/naAction.js";
import { type LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Options for LDA fitting.
 * @category Multivariate analysis
 */
export interface LdaOptions extends NaActionOptions {
    /** Fitting method; only "moment" is supported. Default "moment". */
    method?: "moment" | string;
    /** Prior class probabilities, in class-level order. Defaults to observed class proportions. */
    prior?: readonly number[];
    /**
     * Numerical tolerance for rank determination and within-class covariance calculations. Default 1e-4 for the rank; a
     * variable whose within-groups standard deviation is below `tol` is rejected only when `tol` is given (a constant one
     * always). As MASS's lda,
     * the linear combinations of unit-variance variables whose within-groups variance is below tol^2 are rejected.
     */
    tol?: number;
    /** Return leave-one-out cross-validation predictions instead of a fitted model. Default false. */
    CV?: boolean;
    /** Names for predictor columns in matrix input. */
    xNames?: readonly string[];
    /** Declared class levels, in their order; unused levels remain in `lev` and produce warnings. An observation whose
     * class is not among them is missing (its row is dropped, or an error with `naAction: "fail"`), as R's
     * `factor(g, levels =)` makes it NA. Kept as another name of `levels` for the classes (1.46.0; not with them):
     * prefer `levels`. */
    groupLevels?: readonly GroupLabel[];
    /**
     * The values in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"` are one
     * value; the empty string is missing). Matrix form: `{ grouping: [...] }`, the order of the classes (that of `lev`,
     * the means and the posterior probabilities); every class must be listed (any other is an error), an unused one
     * remains in `lev` with a warning. Formula form: keyed by columns, the response's the order of the classes (a value
     * not listed is missing, its row dropped, as in R) and the factors' the order of their levels.
     */
    levels?: LevelsOption;
}
/** Options for LDA prediction.
 * @category Multivariate analysis
 */
export interface LdaPredictionOptions {
    /** Prediction method; only "plug-in" is supported. Default "plug-in". */
    method?: "plug-in" | string;
    /** New predictor rows, or (after a formula fit) columns by name as `{ x: [1, 6], y: [2, 6] }`; omitted to predict the observations used to fit the model. */
    newdata?: VectorOrMatrix | DataFrame;
    /** Prior class probabilities for this prediction. Defaults to the fitted priors. */
    prior?: readonly number[];
    /** Number of discriminant score dimensions to return (an integer of 1 or more). Defaults to all available dimensions; a larger value uses them all, as R. */
    dimen?: number;
}
/** A labelled LDA result matrix.
 * @category Multivariate analysis
 */
export interface LdaTable {
    /** Row labels, or null when rows are observations without labels. */
    rows: string[] | null;
    /** Column labels, or null when columns are not named. */
    cols: string[] | null;
    /** Numeric matrix entries in row-major order. */
    values: number[][];
}
/** A fitted linear discriminant model.
 * @category Multivariate analysis
 */
export interface LdaFit extends NaActionResult {
    /** Prior class probabilities in the order of `lev`. */
    prior: number[];
    /** Number of training observations in each class. */
    counts: number[];
    /** Class means, with classes in rows and predictors in columns. */
    means: LdaTable;
    /** Metric-normalised discriminant directions, with predictors in rows and dimensions in columns. */
    scaling: LdaTable;
    /** Singular values associated with the discriminant dimensions. */
    svd: number[];
    /** Number of observations used to fit the model. */
    N: number;
    /** Class labels in prediction and prior order. */
    lev: string[];
    /** Warnings produced while fitting the model. */
    warnings: string[];
    /** Unscaled class means retained for prediction. @internal */
    _means: number[][];
    /** Class labels with non-empty training observations. @internal */
    _activeLev: string[];
    /** Prior-weighted center of the predictor columns. @internal */
    _center: number[];
    /** Internal discriminant directions in scaled predictor coordinates. @internal */
    _scaling: number[][];
    /** Inverse pooled within-class covariance matrix. @internal */
    _covInverse: number[][];
    /** Predictor scale factors used internally. @internal */
    _scale: number[];
    /** Column origins in coordinates divided by `_scale`. @internal */
    _origin: number[];
    /** Column spread factors after removing a dominant offset. @internal */
    _spread: number[];
    /** Scaled training predictor matrix. @internal */
    _x: number[][];
    /** Predictor column names. @internal */
    _xNames: string[];
    /** Rank tolerance used to fit the model. @internal */
    _tol: number;
}
/** Plug-in prediction from an LDA fit.
 * @category Multivariate analysis
 */
export interface LdaPrediction extends DataUsageResult {
    /** Predicted class label for each observation (`null` for a row of `newdata` with a missing value, R's NA). */
    class: (string | null)[];
    /** Posterior class probabilities, with classes in columns. */
    posterior: LdaTable;
    /** Discriminant scores for each observation. */
    x: LdaTable;
}
/** Leave-one-out LDA predictions.
 * @category Multivariate analysis
 */
export interface LdaCVResult extends DataUsageResult {
    /** Leave-one-out predicted class label for each training observation. */
    class: (string | null)[];
    /** Leave-one-out posterior class probabilities, with classes in columns. */
    posterior: LdaTable;
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit to all the data. */
    warnings: string[];
}
/**
 * Linear discriminant analysis (moment method). Equivalent to R's `MASS::lda()`. The moment method only. Supports matrix/group and formula/data-frame inputs.
 * Directions are metric-normalised and their signs are deterministic.
 *
 * @param x Predictor matrix.
 * @param grouping Class labels; a row whose label is missing (`null` or NaN) is left out.
 * @param options Prior probabilities, tolerance, and leave-one-out CV.
 * @category Multivariate analysis
 */
export declare function lda(x: VectorOrMatrix, grouping: readonly (GroupLabel | null)[], options?: LdaOptions & {
    CV?: false;
}): LdaFit;
/** Leave-one-out cross-validation result overload. */
/**
 * Leave-one-out cross-validation result overload.
 *
 * @param x Predictor matrix or vector-or-matrix input.
 * @param grouping Class label for each observation; a row whose label is missing (`null` or NaN) is left out.
 * @param options See {@link LdaOptions}; set `CV: true` to request leave-one-out predictions.
 */
export declare function lda(x: VectorOrMatrix, grouping: readonly (GroupLabel | null)[], options: LdaOptions & {
    CV: true;
}): LdaCVResult;
/**
 * Linear discriminant analysis from a formula, e.g. `"class ~ x1 + x2"` or `"class ~ ."`.
 *
 * @param formula Formula.
 * @param data Data frame.
 * @param options Prior probabilities, tolerance, and leave-one-out CV.
 */
export declare function lda(formula: string, data: DataFrame, options?: LdaOptions & {
    CV?: false;
}): LdaFit;
/**
 * Formula-input leave-one-out cross-validation result overload.
 *
 * @param formula Formula with the class variable on the left and predictors on the right.
 * @param data Data frame containing the class and predictor variables.
 * @param options See {@link LdaOptions}; set `CV: true` to request leave-one-out predictions.
 */
export declare function lda(formula: string, data: DataFrame, options: LdaOptions & {
    CV: true;
}): LdaCVResult;
/**
 * Plug-in prediction for a fitted {@link lda} model. Equivalent to R's `predict.lda()`. The plug-in method only.
 *
 * @param fit A fitted LDA model.
 * @param options New observations, prior override, and number of discriminant scores.
 * @category Multivariate analysis
 */
export declare function ldaPredict(fit: LdaFit, options?: LdaPredictionOptions): LdaPrediction;
