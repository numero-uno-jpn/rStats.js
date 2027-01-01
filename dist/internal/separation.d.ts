/**
 * Whether the likelihood of a multinomial logit model has no maximum (separated data). `x` of full column rank, `y` the
 * categories from 0 to K - 1 (0 the reference), the rows of weight 0 left out; `prob` the fitted probabilities
 */
export declare function separated(x: readonly (readonly number[])[], y: readonly number[], weights: readonly number[], K: number, prob: readonly (readonly number[])[]): boolean;
/**
 * Whether the likelihood of a cumulative-link (ordinal) model has no maximum (separated data), with any link whose
 * distribution function rises everywhere. `x` holds the covariates, in columns independent of each other and of the
 * constant, `y` the categories from 0 to K - 1. The probability of row i rises along a direction (b, d_1, ..., d_{K-1}) of
 * the slopes and cut-points with d_{y+1} - x'b >= 0 and x'b - d_y >= 0 (the cut-points above and below its category), which
 * are the inequalities of the lemma above
 */
export declare function ordinalSeparated(x: readonly (readonly number[])[], y: readonly number[], weights: readonly number[], K: number): boolean;
