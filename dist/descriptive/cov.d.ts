import { type CorMethod } from "../htest/cor.js";
import type { Sample } from "../htest/types.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { NamedMatrix } from "../models/aovTables.js";
export type { CorMethod };
/**
 * Handling of missing values, as R's `use`.
 *
 * @category Descriptive statistics
 */
export type CorUse = "everything" | "all.obs" | "complete.obs" | "na.or.complete" | "pairwise.complete.obs";
/**
 * Options for {@link cov} and {@link cor}.
 *
 * @category Descriptive statistics
 */
export interface CovOptions {
    /** Default `"pearson"`. Unambiguous abbreviations are accepted. */
    method?: CorMethod | (string & {});
    /** Default `"everything"`. Unambiguous abbreviations are accepted. */
    use?: CorUse | (string & {});
}
/**
 * Covariance of two vectors, or covariance matrix of the columns of a matrix (or between the columns of `x` and `y`).
 * Equivalent to R's `cov()`. Given a data frame (an object of columns; 1.48.0), the result is a named matrix
 * (`rowNames`, `colNames`, `values`) whose names are the columns', as R's `cov(d)` with its dimnames; with a second data
 * frame `y`, the rows are the columns of `x` and the columns those of `y`. In a data frame, `null` (and NaN) is a
 * missing value, booleans count as 1 and 0, and a column with a string is an error (R's "is.numeric(x) ||
 * is.logical(x) is not TRUE"). A data frame with a vector or a matrix is not supported (a TypeError).
 *
 * @example
 * ```ts
 * cov([1, 2, 3, 4], [2, 4, 5, 9]);       // 3.6666666666666665
 * cov([[1, 2], [2, 4], [3, 5], [4, 9]]); // [[1.6666666666666667, 3.6666666666666665], [3.6666666666666665, 8.666666666666666]]
 * cov({ a: [1, 2, 3, 4], b: [2, 4, 5, 9] }); // { rowNames: ["a", "b"], colNames: ["a", "b"], values: [[1.6667, 3.6667], [3.6667, 8.6667]] }
 * ```
 *
 * @category Descriptive statistics
 */
export declare function cov(x: Sample, y: Sample, options?: CovOptions): number;
export declare function cov(x: Sample | readonly (readonly number[])[], y?: Sample | readonly (readonly number[])[], options?: CovOptions): number | number[][];
export declare function cov(x: DataFrame, y: DataFrame, options?: CovOptions): NamedMatrix;
export declare function cov(x: DataFrame, options?: CovOptions): NamedMatrix;
/**
 * Correlation of two vectors, or correlation matrix of the columns of a matrix (or between the columns of `x` and
 * `y`). Equivalent to R's `cor()`. Pearson correlations are computed in double-double, so they can be slightly more
 * accurate than R's (exactly 1 for perfectly correlated data). Given a data frame (an object of columns; 1.48.0), the
 * result is a named matrix (`rowNames`, `colNames`, `values`) whose names are the columns', as R's `cor(d)` with its
 * dimnames; with a second data frame `y`, the rows are the columns of `x` and the columns those of `y`. In a data
 * frame, `null` (and NaN) is a missing value, booleans count as 1 and 0, and a column with a string is an error (R's
 * "'x' must be numeric"). A data frame with a vector or a matrix is not supported (a TypeError).
 *
 * @example
 * ```ts
 * cor([1, 2, 3, 4], [2, 4, 5, 9]);                         // 0.9647638212377322
 * cor([1, 2, 3, 4], [2, 4, 5, 9], { method: "spearman" }); // 1
 * cor({ a: [1, 2, 3, 4], b: [2, 4, 5, 9] });               // { rowNames: ["a", "b"], colNames: ["a", "b"], values: [[1, 0.9648], [0.9648, 1]] }
 * ```
 *
 * @category Descriptive statistics
 */
export declare function cor(x: Sample, y: Sample, options?: CovOptions): number;
export declare function cor(x: Sample | readonly (readonly number[])[], y?: Sample | readonly (readonly number[])[], options?: CovOptions): number | number[][];
export declare function cor(x: DataFrame, y: DataFrame, options?: CovOptions): NamedMatrix;
export declare function cor(x: DataFrame, options?: CovOptions): NamedMatrix;
