/** The unit in the last place of v; 0 for 0, infinite, NaN and subnormal values (their sums and differences are exact) */
export declare function ulpOf(v: number): number;
/**
 * The error bound of a value given as data: 0 for integers and for multiples of 1/1024 (0.5, 0.25) below 2^32, else one
 * unit in the last place. (From about 1e12 the doubles of decimals are multiples of 1/1024 too: 5000000000000.3)
 */
export declare function dataError(v: number): number;
/** The rounding error of the computed a - b (0 where it is not finite) */
export declare function subtractionError(a: number, b: number): number;
/** Values with the bounds of their rounding errors */
export interface Rounded {
    value: number[];
    error: number[];
}
/** Data with the bounds of {@link dataError} */
export declare const roundedData: (x: readonly number[]) => Rounded;
/** The differences a_i - b, each with its error bound */
export declare function minus({ value, error }: Rounded, b: number, bError?: number): Rounded;
/** The differences a_i - b_i of paired data, each with its error bound (0 for two equal numbers) */
export declare function minusPaired(a: readonly number[], b: readonly number[]): Rounded;
/** The absolute deviations of data x from its median (as computed: `centre`), each with its error bound */
export declare function medianDeviations(x: readonly number[], centre: number): Rounded;
/**
 * The values with every group of ties set to the smallest of the group, so that comparisons for equality find the ties.
 * In ascending order a value joins the group while the error intervals [v - e, v + e] of all its members share a point:
 * a chain of near values does not grow beyond the errors, and a value with a large error does not tie its neighbours to
 * each other. Infinite values tie only with themselves. No NaN
 */
export declare function tieRounded({ value, error }: Rounded): number[];
/**
 * Signed values for the ranking of their magnitudes: 0 where the value is 0 within its error, and the ties of the
 * magnitudes set to one magnitude (the signs stay)
 */
export declare function tieMagnitudes({ value, error }: Rounded): number[];
/** Whether the paired differences a_i - b_i are all equal up to the rounding of the data (36.7 - 36.5, 37 - 36.8, ...) */
export declare function constantDifferences(a: readonly number[], b: readonly number[]): boolean;
/**
 * The degrees of freedom of a studentized range, which starts at 2: a computed value (Welch's, Satterthwaite's,
 * Kenward-Roger's) that is 2 in exact arithmetic often rounds to 1.999999999999997, where ptukey and qtukey are NaN.
 * The distribution moves by less than about 1e-6 over the range taken as 2
 */
export declare const studentizedDf: (df: number) => number;
/**
 * The value at an end of a root search: as computed (R's, which the steps of the search follow), unless its sign is not
 * that with the ties up to rounding, which decides whether the root lies inside
 */
export declare const startValue: (computed: number, tied: number) => number;
