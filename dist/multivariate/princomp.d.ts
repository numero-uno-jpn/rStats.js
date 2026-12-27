import type { MatrixInput } from "../linalg/matrix.js";
import type { Sample } from "../htest/types.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { NamedMatrix } from "../models/aovTables.js";
/**
 * Options for {@link mahalanobis}.
 *
 * @category Multivariate analysis
 */
export interface MahalanobisOptions {
    /** `cov` is already the inverse of the covariance matrix. Default `false`. */
    inverted?: boolean;
}
/**
 * Squared Mahalanobis distances (x - center)' cov^-1 (x - center) of the rows of `x` (a vector is one row). Equivalent
 * to R's `mahalanobis()`. `center` `false` means no centring.
 *
 * @param x Rows of observations; a vector is treated as one row.
 * @param center Centre vector, or `false` to calculate distances without centring.
 * @param cov Covariance matrix; when `options.inverted` is true, supply its inverse.
 * @param options Whether `cov` is already the inverse covariance matrix.
 *
 * @example
 * ```ts
 * mahalanobis([[1, 2], [3, 1]], [2, 1.5], [[1, 0.2], [0.2, 0.5]]); // [2.0652, 2.0652]
 * ```
 *
 * @throws RangeError for mismatched dimensions or a singular `cov`.
 * @category Multivariate analysis
 */
export declare function mahalanobis(x: MatrixInput | Sample, center: Sample | false, cov: MatrixInput, options?: MahalanobisOptions): number[];
/**
 * Options for {@link covWt}.
 *
 * @category Multivariate analysis
 */
export interface CovWtOptions {
    /** Non-negative weights of the rows (scaled to sum 1). Default: equal weights. */
    wt?: Sample;
    /** Also return the correlation matrix. Default `false`. */
    cor?: boolean;
    /** `true` (default): centre at the weighted means; `false`: no centring; or the centre to use. */
    center?: boolean | Sample;
    /** `"unbiased"` (default): divide by 1 - sum(w^2) (w the scaled weights); `"ML"`: the maximum-likelihood estimate. */
    method?: "unbiased" | "ML";
}
/**
 * Result of {@link covWt}.
 *
 * @category Multivariate analysis
 */
export interface CovWtResult {
    /** The weighted covariance matrix. */
    cov: number[][];
    /** The centre used (`false` without centring, as R's 0). */
    center: number[] | false;
    /** The number of rows. */
    nObs: number;
    /** The weights scaled to sum 1, when weights were given. */
    wt?: number[];
    /**
     * The correlation matrix, with `cor: true`: cov_ij / (sd_i sd_j) as R's cov.wt forms it (the diagonal 1 to rounding;
     * NaN where a variance is 0 or not finite, unlike {@link cov2cor}).
     */
    cor?: number[][];
}
/**
 * Result of {@link covWt} of a data frame (1.48.0): the matrices named by the columns, as R's `cov.wt(d)`.
 *
 * @category Multivariate analysis
 */
export interface CovWtFrameResult {
    /** The weighted covariance matrix, its rows and columns named by the columns of the data frame. */
    cov: NamedMatrix;
    /** The centre used, in the order of the columns (`false` without centring, as R's 0). */
    center: number[] | false;
    /** The number of rows. */
    nObs: number;
    /** The weights scaled to sum 1, when weights were given. */
    wt?: number[];
    /**
     * The correlation matrix, with `cor: true`, named as `cov`: cov_ij / (sd_i sd_j) as R's cov.wt forms it (the diagonal
     * 1 to rounding; NaN where a variance is 0 or not finite).
     */
    cor?: NamedMatrix;
}
/**
 * Weighted covariance (and correlation) matrix of the rows of `x`. Equivalent to R's `cov.wt()`. The weights are
 * scaled to sum 1; the unbiased estimate divides the weighted cross-products by 1 - sum(w^2). Given a data frame (an
 * object of columns; 1.48.0), `cov` and `cor` are named matrices (`rowNames`, `colNames`, `values`) whose names are the
 * columns', as R's `cov.wt(d)`; booleans count as 1 and 0, and a missing value (`null`) or a column with a string is
 * R's error "'x' must contain finite values only".
 *
 * @param x Rows of observations used to calculate the weighted covariance matrix, or a data frame (an object of columns).
 * @param options Optional weights, correlation output, centring choice, and covariance estimator method.
 *
 * @example
 * ```ts
 * covWt([[1, 2], [2, 3], [4, 3]], { wt: [1, 2, 1] }).cov;
 * covWt({ a: [1, 2, 4], b: [2, 3, 3] }, { wt: [1, 2, 1] }).cov; // { rowNames: ["a", "b"], colNames: ["a", "b"], values: [[1.9, 0.5], [0.5, 0.3]] }
 * ```
 *
 * @throws RangeError for a value of `x` that is not finite (NaN, ±Infinity; R's "'x' must contain finite values
 *   only"), negative weights or weights that do not sum to a positive number.
 * @category Multivariate analysis
 */
export declare function covWt(x: MatrixInput, options?: CovWtOptions): CovWtResult;
export declare function covWt(x: DataFrame, options?: CovWtOptions): CovWtFrameResult;
/**
 * The correlation matrix of a covariance matrix: V_ij / sqrt(V_ii V_jj), with exact 1 on the diagonal. Equivalent to
 * R's `cov2cor()`. Where a diagonal entry is not positive (or NaN), R's warning "diag(V) had non-positive or NA
 * entries; the non-finite result may be dubious" goes to the warning handler ({@link setWarningHandler}). A named matrix
 * (`rowNames`, `colNames`, `values`: {@link cov} or {@link covWt} of a data frame; 1.48.0) gives a named matrix with the
 * same names, as R keeps the dimnames.
 *
 * @param V Square covariance matrix, or a named matrix.
 *
 * @example
 * ```ts
 * cov2cor([[4, 2], [2, 9]]); // [[1, 0.3333], [0.3333, 1]]
 * ```
 *
 * @category Multivariate analysis
 */
export declare function cov2cor(V: MatrixInput): number[][];
export declare function cov2cor(V: NamedMatrix): NamedMatrix;
/**
 * Options for {@link princomp}.
 *
 * @category Multivariate analysis
 */
export interface PrincompOptions {
    /** Use the correlation matrix (the variables scaled to unit variance). Default `false`. */
    cor?: boolean;
    /** A covariance matrix to use instead of the data's (then `x` may be `null` and there are no scores). */
    covmat?: MatrixInput;
    /** Return the scores. Default `true`. */
    scores?: boolean;
}
/**
 * Result of {@link princomp}.
 *
 * @category Multivariate analysis
 */
export interface PrincompResult {
    /** The standard deviations of the components (the square roots of the eigenvalues). */
    sdev: number[];
    /** The loadings: the eigenvectors as columns (variables x components), each oriented so that its largest absolute element is positive. */
    loadings: number[][];
    /** The centring (NaN with a given covmat). */
    center: number[];
    /** The scaling: 1, or the standard deviations (divisor n) with `cor`. */
    scale: number[];
    /** The number of rows (NaN with a given covmat). */
    nObs: number;
    /** The scores (rows x components), when there are data and `scores` is not false. */
    scores?: number[][];
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Principal components analysis by the eigenvectors of the covariance (divisor n) or correlation matrix. Equivalent
 * to R's `princomp()`. The loadings' signs are fixed by making each column's largest absolute element positive (R's
 * are LAPACK's, so they can differ by sign).
 *
 * @param x Rows of observations; pass `null` when supplying `options.covmat`.
 * @param options Whether to use the correlation matrix, supply a covariance matrix, and compute scores.
 *
 * @example
 * ```ts
 * const pc = princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]]);
 * pc.sdev; // the components' standard deviations
 * ```
 *
 * @throws RangeError for fewer rows than columns, or a covariance matrix that is not non-negative definite.
 * @category Multivariate analysis
 */
export declare function princomp(x: MatrixInput | null, options?: PrincompOptions): PrincompResult;
/**
 * The scores of new rows on the components of a `princomp` fit: (x - center) / scale times the loadings. Equivalent
 * to R's `predict.princomp()`.
 *
 * @param fit Fitted principal-components result returned by {@link princomp}.
 * @param newdata New observations with columns in the same order as the fitted data; a vector is treated as one row.
 *
 * @example
 * ```ts
 * const pc = princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]]);
 * princompPredict(pc, [[3, 1]]);
 * ```
 *
 * @category Multivariate analysis
 */
export declare function princompPredict(fit: PrincompResult, newdata: MatrixInput | Sample): number[][];
/**
 * The importance of the components of a `princomp` fit: their standard deviations, proportions of the variance and
 * cumulative proportions. Equivalent to R's `summary.princomp()`.
 *
 * @example
 * ```ts
 * princompSummary(princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]])).proportion;
 * ```
 *
 * @param fit Result returned by {@link princomp}.
 * @category Multivariate analysis
 */
export declare function princompSummary(fit: PrincompResult): {
    /** The standard deviations of the components. */
    sdev: number[];
    /** The proportion of the total variance of each component. */
    proportion: number[];
    /** The running sum of `proportion`. */
    cumulative: number[];
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit. */
    warnings: string[];
};
/**
 * Options for {@link varimax}.
 *
 * @category Multivariate analysis
 */
export interface VarimaxOptions {
    /** Kaiser normalisation (the rows scaled to unit length during the rotation). Default `true`. */
    normalize?: boolean;
    /** The relative tolerance of the criterion's increase that stops the iterations. Default `1e-5`. */
    eps?: number;
}
/**
 * Varimax rotation of a loadings matrix (variables x factors). Equivalent to R's `varimax()`. Returns the rotated
 * loadings and the rotation matrix (loadings = x rotmat).
 *
 * @param x Loadings matrix, with variables in rows and factors in columns.
 * @param options Whether to apply Kaiser normalisation and the relative convergence tolerance.
 *
 * @example
 * ```ts
 * varimax([[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]]).loadings;
 * ```
 *
 * The rotation is scale-equivariant: loadings beyond about 1e±30 are rotated as the same loadings scaled by a power
 * of 2 (R stops with "infinite or missing values in 'x'" where its row lengths or cubes underflow or overflow, as for
 * loadings of 1e-300 or 1e294).
 *
 * @throws RangeError for loadings that are not finite (NaN, ±Infinity), as R: "infinite or missing values in 'x'".
 * @category Multivariate analysis
 */
export declare function varimax(x: MatrixInput, options?: VarimaxOptions): {
    /** The rotated loadings (variables x factors). */
    loadings: number[][];
    /** The rotation matrix (factors x factors). */
    rotmat: number[][];
};
/**
 * Options for {@link promax}.
 *
 * @category Multivariate analysis
 */
export interface PromaxOptions {
    /** The power of the target (Hendrickson and White's m). Default `4`. */
    m?: number;
}
/**
 * Promax (oblique) rotation of a loadings matrix after a normalised varimax. Equivalent to R's `promax()`. Returns the
 * rotated loadings and the rotation matrix (loadings = x rotmat).
 *
 * @param x Loadings matrix, with variables in rows and factors in columns.
 * @param options Power of the target pattern used by the promax rotation.
 *
 * @example
 * ```ts
 * promax([[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]]).loadings;
 * ```
 *
 * Scale-equivariant as {@link varimax} (R stops where its powers of the loadings underflow or overflow).
 *
 * @throws RangeError for loadings that are not finite (NaN, ±Infinity), as R: "infinite or missing values in 'x'".
 * @category Multivariate analysis
 */
export declare function promax(x: MatrixInput, options?: PromaxOptions): {
    /** The rotated loadings (variables x factors). */
    loadings: number[][];
    /** The rotation matrix (factors x factors). */
    rotmat: number[][];
};
