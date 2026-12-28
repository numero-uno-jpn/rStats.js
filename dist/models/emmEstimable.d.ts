/** The null basis of a model matrix, and how a linear function is compared with it */
export interface NullBasis {
    /** The null vectors (of length 1), in the columns divided by `scales` */
    basis: number[][];
    scales: number[];
    /**
     * For the vectors whose column is a combination of nearly collinear ones: the coordinates in which a linear function
     * is judged (see {@link nullBasisOf}); undefined for a vector judged by its product with the function
     */
    judged?: (JudgedVector | undefined)[];
}
interface JudgedVector {
    /** The columns of the model, in the order of `r` */
    order: number[];
    /** R of the orthogonal basis of those columns */
    r: number[][];
    /** The place of the aliased column in `order` */
    at: number;
    /** The least distance from the relation of the columns that counts, for a function of size 1 in the basis */
    tolerance: number;
}
/** A model matrix of full column rank */
export declare const NO_NULL: NullBasis;
/**
 * The null basis of a model matrix of full column count p with aliased columns (those with NaN coefficients), in the
 * space of the columns divided by powers of two near their largest values (where the estimability of a linear function
 * does not depend on the columns' units): for each aliased column j the vector with 1 at j and −b at the kept columns, b
 * the least-squares coefficients of column j on the kept ones. A linear function l is estimable when (l / scale) · n = 0
 * for every such n (log 7.8: x + 1e15 aliased with the intercept makes its slope non-estimable).
 *
 * Where the columns are nearly collinear (a calendar year and its square, or the year and the constant), X'X has lost
 * digits that this comparison needs: b comes from an orthogonal basis of the columns. If j is a combination of them to rounding, l is
 * also judged in that basis: how far l_j is from the relation, beside the spread of column j and the size of l there. The
 * product with n compares it with the values of the columns, beside which a departure of a few days in a date is small.
 */
export declare function nullBasisOf(x: readonly (readonly number[])[], aliased: readonly boolean[]): NullBasis;
/** The null basis of a model of k responses with the same model matrix, its coefficients stacked by response */
export declare function stackedNullBasis(of: NullBasis, k: number): NullBasis;
/** The components of a linear function along the null vectors, 0 where they are rounding: all 0 for an estimable one */
export declare function nullComponents(of: Pick<NullBasis, "basis" | "scales">, l: readonly number[]): number[];
export declare function symInv(a: number[][]): number[][];
export {};
