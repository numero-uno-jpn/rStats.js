import { type DD } from "../special/dd.js";
type Values = ArrayLike<number>;
/** Shorter vectors take the loops of summary.ts */
export declare const LANES_MIN = 64;
/** The terms of a deviation from the mean that do not depend on the value (Center of summary.ts) */
interface Terms {
    xs: Values;
    n1: number;
    s6: number;
    e8: number;
}
/** The sum hi + lo of the values, and a bound on what its steps rounded away (boundedSum) */
export declare function laneSum(x: Values): {
    hi: number;
    lo: number;
    shift: number;
    lost: number;
} | undefined;
/** The sum of the deviations of x from a mean (meanFromSum) */
export declare function laneDeviations(x: Values, n1: number, s6: number, e8: number): DD | undefined;
/** The sum of the squared deviations (sumProducts of one variable) */
export declare function laneSquares(cx: Terms): DD | undefined;
/** The sum of the products of the deviations (sumProducts of two variables) */
export declare function laneProducts(cx: Terms, cy: Terms): DD | undefined;
/**
 * The sum hi + lo of the values in plain additions, and a bound on its error. Every value is cut in two without error,
 * by adding and subtracting a power of 2 (sigma) of at least 2 n max |x|: the high parts are multiples of 2^-53 sigma
 * whose sums stay below sigma, so that they are added exactly; the low parts are at most 2^-53 sigma, and so is the
 * rounding of their sum about n^2 / 4 times 2^-106 sigma (the extraction of Rump, Ogita and Oishi, 2008). undefined
 * where a value is not a finite number, and out of the range in which this holds.
 */
export declare function splitSum(x: Values): {
    hi: number;
    lo: number;
    lost: number;
} | undefined;
/** Where the values of a variable are cut (cutOf): x = c + a + b, a a multiple of grid, |b| at most grid / 2 */
export interface Cut {
    x: Values;
    /** A value near the mean that is taken off every value without rounding, or 0 */
    c: number;
    /** The largest |x - c| */
    size: number;
    grid: number;
    /** x - c + cut - cut rounds to the grid */
    cut: number;
}
/** A double-double sum and a bound on its error */
export interface Bounded {
    s: DD;
    lost: number;
}
/**
 * Where to cut the values of x so that the sums of a and of a^2 (and of a a' with another variable) are exact: a is a
 * multiple of grid, and n size^2 at most 2^53 grid^2. c is taken off where that is exact (every value within a factor
 * of 2 of it, Sterbenz). undefined for a value that is not a finite number, constant data and extreme magnitudes
 */
export declare function cutOf(x: Values): Cut | undefined;
/**
 * The sum of x - c, that of the squared deviations from the mean, (a + b)^2 = a^2 + b (x - c + a), and the exact sum
 * `squares` of the a^2, which bounds that of the sizes: sum |a| <= sqrt(n sum a^2)
 */
export declare function splitSquares(k: Cut): {
    sum: Bounded;
    ss: Bounded;
    squares: number;
} | undefined;
/** The sum of the products of the deviations of two variables, a a' + (b (y - c') + a b'), with their sums and sums of a^2 */
export declare function splitProducts(kx: Cut, ky: Cut, sx: Bounded, sy: Bounded, xx: number, yy: number): Bounded;
export {};
