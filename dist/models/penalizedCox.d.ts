/** A sparse row of Z: the columns (0-based, among the q random coefficients) and their values */
export interface SparseRow {
    cols: number[];
    vals: number[];
}
/** The data of a penalized Cox fit, sorted by stratum, then time (stop time) */
export interface PenalizedCoxData {
    /** Stop (or event) times, merged within tolerance, sorted within each stratum */
    time: number[];
    /** Start times of counting-process data */
    start?: number[];
    event: boolean[];
    weight: number[];
    /** Whether the row is the last of its stratum */
    stratumEnd: boolean[];
    /** Fixed-effects covariates (rows of length p) */
    x: number[][];
    /** Random-effects design rows */
    z: SparseRow[];
    /** Offsets of the linear predictor (0 if absent) */
    offset: number[];
    /** Number of random coefficients */
    q: number;
    /** Number of fixed coefficients */
    p: number;
    efron: boolean;
}
/**
 * A symmetric matrix of the m = q + p coefficients (b first) in which the elements between two coefficients marked
 * sparse (both b's, j ≠ k) are zero: the diagonal of the sparse ones, the block of the sparse rows against the dense
 * columns, and the dense block
 */
export interface StructuredMatrix {
    m: number;
    /** Indices (into 0..m−1) of the sparse coefficients, increasing */
    sparse: number[];
    /** Indices of the dense coefficients, increasing */
    dense: number[];
    /** Diagonal of the sparse coefficients */
    diag: Float64Array;
    /** |sparse| × |dense| block, row-major */
    sd: Float64Array;
    /** |dense| × |dense| block, row-major (symmetric, full) */
    dd: Float64Array;
}
export declare function structuredZeros(m: number, sparseFlags: readonly boolean[]): StructuredMatrix;
/** The structured matrix of `flags` (the elements between two flagged coefficients j ≠ k dropped) from a full one */
export declare function dropSparse(full: StructuredMatrix, flags: readonly boolean[]): StructuredMatrix;
/** The element (j, k) */
export declare function structuredGet(s: StructuredMatrix, j: number, k: number): number;
/** Log partial likelihood, gradient and information at the coefficients (b, β) */
export interface PenalizedCoxEvaluation {
    loglik: number;
    /** ∂ log PL / ∂(b, β) */
    grad: Float64Array;
    /** −∂² log PL / ∂(b, β)² (with the sparse approximation), when asked for */
    info?: StructuredMatrix;
    /** The linear predictors of the sorted rows */
    eta: Float64Array;
}
/** The linear predictors of the sorted rows at (b, β) */
export declare function linearPredictors(data: PenalizedCoxData, coef: ArrayLike<number>): Float64Array;
/**
 * The log partial likelihood, its gradient and (with `withInfo`) its information at coef = (b, β). Each stratum's
 * risk sums are taken in units of e^M, M the largest linear predictor of the stratum. `sparseFlags` marks the
 * coefficients whose mutual off-diagonal elements of the information are dropped (coxme's sparse approximation).
 */
export declare function evaluatePenalizedCox(data: PenalizedCoxData, coef: ArrayLike<number>, withInfo: boolean, sparseFlags?: readonly boolean[]): PenalizedCoxEvaluation;
/** The Cholesky factor of a structured matrix: the sparse diagonal's roots, the scaled block and the dense factor */
export interface StructuredFactor {
    s: StructuredMatrix;
    /** sqrt of the sparse diagonal */
    dsq: Float64Array;
    /** L_DS = S_DS / sqrt(d) (|sparse| × |dense|, row-major) */
    lsd: Float64Array;
    /** The lower Cholesky factor of the Schur complement (|dense| × |dense|, row-major) */
    ld: Float64Array;
    /** Whether a pivot was not positive */
    singular: boolean;
    /** log det of the whole matrix */
    logDet: number;
    /** log det of the leading block of the first `qLead` coefficients, if asked for */
    logDetLead?: number;
}
/**
 * Cholesky factorisation of a structured matrix (sparse coefficients first, their block diagonal). `leadCount` asks
 * for the log determinant of the block of the coefficients 0..leadCount−1 too (the b block, H_bb), which needs the
 * dense coefficients among them to come before the others in `s.dense` (they do: the indices are increasing).
 */
export declare function factorStructured(s: StructuredMatrix, leadCount?: number): StructuredFactor;
/** Solves A y = v with the factor (v indexed by coefficient) */
export declare function solveStructured(f: StructuredFactor, v: ArrayLike<number>): Float64Array;
/**
 * Selected elements of the inverse: the full columns of the given coefficients (each a solve), and the diagonal of
 * the inverse (each sparse coefficient's diagonal from the factor without a full solve: (A⁻¹)_jj = 1/d_j +
 * l_j' S⁻¹ l_j, l_j = S_jD / d_j; each dense one from the inverse of the Schur complement)
 */
export declare function inverseDiagonal(f: StructuredFactor): Float64Array;
/** The inverse's block of the given coefficients (columns by solves) */
export declare function inverseBlock(f: StructuredFactor, idx: readonly number[]): number[][];
