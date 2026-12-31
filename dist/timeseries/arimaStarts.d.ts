/**
 * Starting points for the exact likelihood of an ARMA(p, q) model by a search over the MA part alone. That likelihood
 * often has several maxima, and a search from the conditional sum of squares ends at a lower one in about one of five
 * short series (Wheeler and Ionides, arXiv 2310.01198; experiments/arima-starts/log.ja.md).
 *
 * Given the MA coefficients the innovations after the first p values are linear in the AR coefficients, the constant and
 * the q innovations before them. Those have the variance of the innovations, a row of 1 for each, so that a regression
 * gives the likelihood given the first p values: from the sum of squares and log det(I + Z'Z), Z the columns of the
 * innovations before.
 *
 * A seasonal part with P and Q at most 1 adds Theta, whose MA terms at the lags s to s + q have s q more innovations before,
 * and Phi, through whose polynomial the series goes first: the grid has these too. A model with differencing is searched on
 * its differences.
 */
/** Whether `arima` looks for higher maxima than the one beside its start */
export declare const isSearching: () => boolean;
/**
 * `f` with the fits of `arima` at the maximum beside their start: autoArima's candidates. It rejects a model with a root
 * near the unit circle, where a higher maximum often is, and would lose the model whose usable maximum is inside
 */
export declare function besideStart<T>(f: () => T): T;
/** The model of {@link arimaStarts}: `period` is that of the seasonal part (P and Q are 0 or 1) */
interface Orders {
    p: number;
    q: number;
    P: number;
    Q: number;
    period: number;
    withMean: boolean;
}
/** Whether the n values (after differencing) are enough for the search over the model, and the grid is not too large */
export declare function canSearch(n: number, orders: Orders): boolean;
/**
 * Starts [ar, ma, Phi, Theta, mean] (without those the model does not have) from the tops of the grid and from the best
 * point of each of its faces where an MA root is on the unit circle; the highest by `exact` first, at most `most`.
 * `prepared`: the start as the search takes it (its AR part made stationary)
 */
export declare function arimaStarts(series: readonly number[], orders: Orders, most: number, prepared: (start: number[]) => number[], exact: (start: number[]) => number): number[][];
export {};
