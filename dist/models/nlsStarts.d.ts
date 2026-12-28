/**
 * Starting values of the self-starting models of `nls` by variable projection (Golub and Pereyra 1973): given the one or
 * two parameters of the shape of the curve, its asymptotes and amplitudes are a linear regression, so that the sum of
 * squares on a grid of the shapes alone shows where its minima are.
 *
 * Written for rStats.js (no ported code) from the formulas of the models in R's help pages.
 */
/**
 * The parameters of `model` at the low points of the grid, the lowest first (at most three); empty for a model without a
 * linear part here and for an x it does not take
 */
export declare function separableStarts(model: string, x: readonly number[], y: readonly number[], weights: readonly number[]): Record<string, number>[];
