/**
 * sqrt(rss / df); where `rss` overflowed or underflowed (a response near 1e200 or 1e-200) from the residuals
 * (weighted by `weights`) scaled by the largest of them
 */
export declare function residualScale(rss: number, residuals: readonly number[], weights: readonly number[] | undefined, df: number): number;
