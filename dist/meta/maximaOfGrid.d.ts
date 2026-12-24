/**
 * 0 and a geometric grid of values of a variance component. The likelihood depends on it through v_i + tau2, so as a
 * function of log(tau2) it varies on the scale of 1 between the least and the largest variance and above it, and is
 * nearly linear in tau2 far below the least; beyond the sum of squares of the estimates it falls. `ratio` between points
 */
export declare function varianceGrid(least: number, largest: number, sumOfSquares: number, ratio?: number): number[];
/** The indices of the local maxima among values on a grid (an end point too; the first of equal ones) */
export declare function peaks(values: readonly number[]): number[];
/**
 * The peak of the grid that stands for the maximum at `at`, whose value is `here`: beside it where neither neighbour on
 * the grid is higher, otherwise the one reached by climbing from it. Undefined: no point of the grid stands for it
 */
export declare function ownPeak(grid: readonly number[], values: readonly number[], at: number, here: number): number | undefined;
