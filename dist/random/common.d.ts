/** Generate n random values. As in R, n must be non-negative (fractions are truncated) */
export declare function generate(n: number, f: () => number): number[];
/** Integer power x^n (by repeated squaring; Math.pow is not used, to round the same way as R's generators) */
export declare function powInt(x: number, n: number): number;
/** A distribution parameter that R recycles: a number or a vector (R's recycling rule of the r, d, p and q functions) */
export type RecycledParam = number | readonly number[] | Float64Array;
/** The value of `p` at 0-based position `i`, recycled (a number is the same everywhere) */
export declare function recycledAt(p: RecycledParam, i: number): number;
/** A copy of `o` without the entries that are undefined (an option not given) */
export declare function defined<T extends object>(o: T): {
    [K in keyof T]?: Exclude<T[K], undefined>;
};
/**
 * Generate n values with distribution parameters that are vectors, recycled as R does: draw i uses element i mod length of each
 * parameter, one draw after another (so the stream is that of R). An empty vector gives NaN throughout (R's NA with a warning).
 * An undefined parameter (not given) is passed on as undefined.
 *
 * The r functions come here for any parameter that is not a number, and draw again with one element of each: a value that
 * is neither a number nor an array of numbers (or a missing required one) would come back here without end, so it is a
 * TypeError.
 */
export declare function recycleDraws(n: number, params: readonly (RecycledParam | undefined)[], draw: (...v: (number | undefined)[]) => number): number[];
/** A TypeError for a parameter that is neither a number nor an array of numbers (undefined: not given) */
export declare function checkParams(params: readonly (RecycledParam | undefined)[]): void;
