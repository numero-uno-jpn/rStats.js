import type { DataFrame } from "../models/modelFrame.js";
import { type NaActionOptions, type NaActionResult } from "../models/naAction.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Options of {@link naiveBayes}.
 *
 * @category Multivariate analysis
 */
export interface NaiveBayesOptions extends NaActionOptions {
    /** Laplace smoothing of the categorical predictors (e1071's `laplace`): added to every count. Default 0 */
    laplace?: number;
    /**
     * The levels of categorical columns (and of the class), in order; otherwise their sorted distinct values. Values
     * are matched by their text (numbers and booleans may be given). The class of the form (x, y) is `y`
     * (`{ y: [...] }`, the order of `levels` and the posterior probabilities): every class must then be listed (any
     * other value is an error, 1.46.0; the empty string is missing).
     */
    levels?: LevelsOption;
}
/**
 * A predictor of a {@link NaiveBayesFit}
 *
 * @category Multivariate analysis
 */
export type NaiveBayesTable = {
    /** A numeric predictor: its mean and standard deviation within each class (NaN for a class without values) */
    readonly kind: "numeric";
    readonly mean: readonly number[];
    readonly sd: readonly number[];
} | {
    /** A categorical predictor: its levels, and their proportions within each class (rows: classes) */
    readonly kind: "categorical";
    readonly levels: readonly string[];
    readonly prob: readonly (readonly number[])[];
};
/**
 * A naive Bayes classifier (e1071's `naiveBayes`).
 *
 * @category Multivariate analysis
 */
export interface NaiveBayesFit extends NaActionResult {
    /** The classes (the levels of the response) */
    readonly levels: readonly string[];
    /** The number of training rows of each class (e1071's `apriori`) */
    readonly apriori: readonly number[];
    /** The predictors in order, each with its table */
    readonly predictors: readonly string[];
    /** Each predictor's table by name (e1071's `tables`): its mean and standard deviation within each class, or its levels' proportions within each class */
    readonly tables: Readonly<Record<string, NaiveBayesTable>>;
    /** R's warnings. */
    readonly warnings: readonly string[];
}
/**
 * Options of {@link naiveBayesPredict}.
 *
 * @category Multivariate analysis
 */
export interface NaiveBayesPredictOptions {
    /** `"class"` (the default: the most probable class of each row) or `"raw"` (the posterior probabilities) */
    type?: "class" | "raw";
    /**
     * The value that replaces probabilities (and standard deviations) at most `eps`. Default 0.001. Without `threshold` and
     * `eps` given, a normal density too small for a number is not replaced: its logarithm is used.
     */
    threshold?: number;
    /** The bound under which a probability or standard deviation is replaced by `threshold`. Default 0 */
    eps?: number;
}
type Cell = number | string | boolean | null | undefined;
/**
 * A naive Bayes classifier: class priors from the class counts, a normal density within each class for each numeric
 * predictor (its mean and standard deviation) and the proportions of the levels within each class for each
 * categorical one (strings, logicals; smoothed by `laplace`). Missing values are left out per predictor. Use
 * {@link naiveBayesPredict} for the classes or posterior probabilities of new rows. Equivalent to `e1071::naiveBayes()`
 * in R.
 *
 * @param formula - `"y ~ ."` or `"y ~ x1 + x2"` (no transformations)
 * @param data - the training rows: the class column and the predictors
 * @param options - smoothing and prior-probability settings for the classifier
 * @category Multivariate analysis
 * @example
 * ```ts
 * const data = { y: ["a", "a", "b", "b", "b", "a"], x1: [1, 2, 3, 4, 5.5, 1.5], x2: ["u", "v", "u", "u", "v", "v"] };
 * const fit = naiveBayes("y ~ .", data);
 * naiveBayesPredict(fit, { x1: [1.2, 4.8], x2: ["u", "v"] });   // ["a", "b"]
 * ```
 */
export declare function naiveBayes(formula: string, data: DataFrame, options?: NaiveBayesOptions): NaiveBayesFit;
/**
 * A naive Bayes classifier from the predictors (columns of a data frame, or a matrix whose columns are named by
 * `names`) and the classes, as e1071's `naiveBayes(x, y)`.
 *
 * @param x Training predictor columns, or a numeric matrix with predictors in columns.
 * @param y Class label for each training row.
 * @param options Smoothing and prior-probability settings, with optional names for matrix columns.
 */
export declare function naiveBayes(x: DataFrame | readonly (readonly number[])[], y: readonly Cell[], options?: NaiveBayesOptions & {
    names?: readonly string[];
}): NaiveBayesFit;
/**
 * The classes (or, with `type: "raw"`, the posterior probabilities of the classes) of new rows from a
 * {@link naiveBayes} classifier. A missing value, or a level that training did not see, leaves its predictor out;
 * probabilities (and standard deviations) at most `eps` are replaced by `threshold` (a normal density that underflows only
 * where one of the two is given: e1071 always replaces it, which depends on the unit of the variable). Equivalent to
 * `e1071::predict.naiveBayes()` in R.
 *
 * @param fit - a result of {@link naiveBayes}
 * @param newdata - the new rows: a column per predictor (or rows of a matrix in the order of the predictors)
 * @param options - prediction settings; `type: "raw"` requests posterior probabilities instead of class labels
 * @category Multivariate analysis
 */
export declare function naiveBayesPredict(fit: NaiveBayesFit, newdata: DataFrame | readonly (readonly number[])[], options: NaiveBayesPredictOptions & {
    type: "raw";
}): number[][];
/**
 * Predicts class labels for new rows using a fitted naive Bayes classifier.
 *
 * @param fit Naive Bayes classifier fit returned by {@link naiveBayes}.
 * @param newdata New rows as predictor columns or a matrix in predictor order.
 * @param options Prediction settings, including whether to return posterior probabilities.
 */
export declare function naiveBayesPredict(fit: NaiveBayesFit, newdata: DataFrame | readonly (readonly number[])[], options?: NaiveBayesPredictOptions): (string | null)[];
export {};
