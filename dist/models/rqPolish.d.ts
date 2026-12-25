import { type DD } from "../special/dd.js";
/** The linear program of one design, response and weights at tau, in the coordinates g of b = T g */
export interface CheckLoss {
    y: readonly number[];
    w: readonly number[];
    tau: number;
    /** X T */
    q: DD[][];
    /** The sizes of the terms that add up to the entries of X T: what their rounding is relative to */
    terms: number[][];
    t: number[][];
    /** Whether a column is a combination of the others to the rounding of its cells */
    dependent: boolean;
    /** The least share of a column of X that lies outside the span of the columns before it */
    smallest: number;
}
/** The coordinates of a design: T, X T and the sizes of its terms */
export declare function rqCoordinates(x: readonly (readonly number[])[]): Pick<CheckLoss, "q" | "terms" | "t" | "smallest" | "dependent">;
/** A row of the design (of new data) in the coordinates: x T, its large terms cancelled in double-double */
export declare function coordinateRow({ T }: {
    T: readonly (readonly number[])[];
}, row: readonly number[]): number[];
/** b = T g */
export declare function fromCoordinates(problem: Pick<CheckLoss, "t">, g: readonly DD[]): DD[];
/** A vertex: its coordinates and the rows it fits exactly */
export interface RqVertex {
    g: DD[];
    basis: number[];
}
/** The coefficients of the minimum found from the vertex next to `start`, undefined where none could be certified */
export declare function rqMinimum(problem: CheckLoss, x: readonly (readonly number[])[], start: readonly number[]): number[] | undefined;
/**
 * The check of the coefficients `beta`: "minimum" up to the rounding of their own digits (they are then kept as they
 * are, the choice among several optimal vertices included), the coefficients of a smaller check loss, or "unknown"
 * where no minimum could be certified. `slack` is a difference in loss that the caller accepts
 */
export declare function rqImprove(problem: CheckLoss, x: readonly (readonly number[])[], beta: readonly number[], slack?: number): number[] | "minimum" | "unknown";
/** The rank inversion of one coefficient on tied data, prepared for {@link tiedRankLimit} */
export interface TiedRank {
    /** The other columns of the design as an orthogonal basis of their span, and column j less its projection on them */
    others: number[][];
    own: number[];
    /** The least and the greatest score that any dual vector gives, over the scale of the statistic */
    up: number;
    down: number;
    scale: number;
    /** The starts, one for each of the responses without ties: the residuals of the data and those of the response moved */
    starts: {
        basis: number[];
        residual: number[];
        moved: number[];
        at: number;
    }[];
    estimate: number;
}
/**
 * The starts of the paths of {@link tiedRankLimit}. A response without ties is y + e v for a small e and v without a pattern; its fit is a vertex of the minimum of the
 * check loss
 */
export declare function tiedStarts(problem: CheckLoss, vertex: RqVertex, count: number): {
    basis: number[];
    residual: number[];
    moved: number[];
    g: DD[];
}[];
/** What {@link tiedRankLimit} needs for coefficient j */
export declare function tiedRank(problem: CheckLoss, starts: ReturnType<typeof tiedStarts>, j: number, estimate: number): TiedRank;
/**
 * A limit of the inversion of the rank-score test on tied data: the limit, as the ties are taken apart by less and less, of
 * the path followed without ties (`rqRankEndpoint` in rq.ts), so that there is one rule for both. The
 * residuals of y + e v reach 0 one after another, which gives the order in which those of y do; the statistic is recorded
 * after each of them at the place where the residual of y itself is 0, and the limit is the interpolation between the two
 * values around the critical one. That order depends on v, as it does on any small noise in the data: the median over several v is taken, which the order of the rows of the data does not change.
 * Undefined where no path could be followed. `upsideDown`: the response is that of the data with its sign changed
 */
export declare function tiedRankLimit(rank: TiedRank, tau: number, direction: 1 | -1, critical: number, back: number, upsideDown?: boolean): number | undefined;
/** The vertex of the minimum that the rows of the smallest residuals of `beta` lead to */
export declare function rqVertex(problem: CheckLoss, x: readonly (readonly number[])[], beta: readonly number[]): RqVertex | undefined;
