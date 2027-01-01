/** The values of x (not NaN) by buckets in the order of the values: bucket[i] that of x[i], the bucket b from start[b] on */
interface Buckets {
    bucket: Int32Array;
    start: Int32Array;
}
/** The values of x in ascending order, a new array: the same values in the same places as [...x].sort((a, b) => a - b) */
export declare function sortNumbers(x: readonly number[]): number[];
/**
 * The values of x by their position in ascending order: at(i) is sortNumbers(x)[i], without sorting all of them
 * (quickselect), for a few positions of long data. The positions asked for before bound the search of the next one.
 * No random numbers: the pivot is the median of three values, and a search that does not close in sorts what is left
 */
export declare function orderStatistics(x: readonly number[]): (i: number) => number | undefined;
/** The runs of equal values of x: the distinct values in ascending order with the first and last position (0-based) of each */
export interface Runs {
    /** The number of distinct values */
    count: number;
    value: Float64Array;
    first: Int32Array;
    last: Int32Array;
    /** The buckets of the values of `of`, for their ranks */
    sorted?: {
        of: readonly number[];
        buckets: Buckets;
    };
}
/** The runs of x (no NaN; -0 and 0 are equal) */
export declare function runsOf(x: readonly number[]): Runs;
/** The rank of every value of x from its runs: rankOf(first, last) of the run of the value */
export declare function ranksFromRuns(x: readonly number[], runs: Runs, rankOf: (first: number, last: number) => number): number[];
/** The mean rank (1-based) of a run */
export declare const meanRank: (first: number, last: number) => number;
/** The sizes of the runs of 2 or more, in ascending order of their values */
export declare function tiesOfRuns({ count, first, last }: Runs): number[];
/** Whether every value is a number other than NaN (strings reach the ranks of untyped callers: they rank by comparison) */
export declare function allNumbers(x: readonly number[]): boolean;
/** The mean ranks of x (no NaN) and the sizes of its groups of ties (in ascending order of their values), from one sort */
export declare function rankAndTies(x: readonly number[]): {
    ranks: number[];
    ties: number[];
};
/** The sizes of the runs of 2 or more equal values of sorted data */
export declare function tieSizes(sorted: readonly number[]): number[];
export {};
