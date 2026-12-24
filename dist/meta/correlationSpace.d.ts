type Matrix = number[][];
export interface CorrelationSpace {
    /** The number of coordinates: the pairs that are not fixed */
    size: number;
    /** The least eigenvalue of its matrices is above this (negated): rounding where the fixed entries leave next to no room */
    slack: number;
    /** The levels in their order: the first of the coordinates of each, their number, whether it is fixed with one before it */
    rows: readonly {
        level: number;
        from: number;
        count: number;
        bound: boolean;
    }[];
    /** The matrix at the coordinates w; the coordinates of a level of `direct` are the entries of its row of L themselves */
    at(w: readonly number[], direct?: ReadonlySet<number>): Matrix | undefined;
    /** The coordinates of the matrix nearest to R by rows (R itself if it is one of them and not singular); NaN: any value */
    near(R: Matrix, direct?: ReadonlySet<number>): number[] | undefined;
}
/** The space of the q x q correlation matrices with the entries `given` (i, j); undefined if there is none */
export declare function correlationSpace(q: number, given: (i: number, j: number) => number | undefined): CorrelationSpace | undefined;
/**
 * A test whether the entries of a q x q matrix with `given` are entries of a correlation matrix (to `slack`).
 * If the given pairs form a chordal graph: whether each complete set of them is positive semi-definite. If not (a ring of 4
 * levels), with a_ij = acos(r_ij) / pi: whether for each ring of pairs and each odd number of its a_ij, taken as 1 - a_ij,
 * the sum over the ring is 1 or more (Barrett, Johnson and Tarazaga 1993, The real positive definite completion problem
 * for a simple cycle, Linear Algebra Appl. 192, 3-31). That is enough unless 4 levels are joined each with each, directly
 * or through others; then the other entries are looked for too, or where not `thorough`, those last found are taken.
 */
export declare function partialCorrelation(q: number, given: (i: number, j: number) => boolean, slack?: number): {
    chordal: boolean;
    test: (R: Matrix, thorough?: boolean) => boolean;
};
/**
 * The matrix with the entries `fixed` and 1 on the diagonal whose least eigenvalue is the largest, and this eigenvalue: the
 * entries are those of a correlation matrix if it is not below 0. If it is l < 0, those of (R - l I) / (1 - l) are. The
 * problem is convex: the least s with R + s I positive semi-definite, by a barrier (the maximum of log det(R + s I) - t s for
 * rising t, by Newton's method; Boyd and Vandenberghe 2004, Convex Optimization, chapter 11), accurate to about q / t
 */
export declare function innermost(q: number, fixed: (i: number, j: number) => number | undefined): {
    R: Matrix;
    least: number;
};
/** A correlation matrix with the entries `fixed`, well inside where there is room; undefined if there is none */
export declare function completed(q: number, fixed: (i: number, j: number) => number | undefined): Matrix | undefined;
export {};
