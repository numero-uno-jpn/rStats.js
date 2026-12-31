/**
 * A likelihood that bounds what a row can cost (the cauchit link's) has a maximum for each way of giving up the rows that
 * do not fit, and a far row draws a search to a maximum where the others are given up. In the way of Peña and Yohai (1999)
 * the starts are the fits without the half of the rows that is lowest, highest, or farthest from 0 in each principal
 * component of the columns: the rows that are kept, three sets for each component.
 */
export declare function rowsKept(x: readonly (readonly number[])[]): number[][];
/** Up to this number of rows a fit also starts from samples of the rows; the misses without them had 47 or fewer */
export declare const DRAWN: {
    rows: number;
    samples: number;
};
/**
 * How often each row is drawn in `count` samples of the rows with replacement: starts of a search in the way of Wood
 * (2001, bootstrap restarting). In a small table the ways of giving up rows that {@link rowsKept} offers are too few,
 * with a factor above all. The draws are the same at every call, and go by the rows' values and not by their order.
 */
export declare function rowsDrawn(rows: readonly (readonly number[])[], count: number): number[][];
