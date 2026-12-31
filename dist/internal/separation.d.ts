/**
 * Whether the likelihood of a multinomial logit model has no maximum (separated data). `x` of full column rank, `y` the
 * categories from 0 to K - 1 (0 the reference), the rows of weight 0 left out; `prob` the fitted probabilities
 */
export declare function separated(x: readonly (readonly number[])[], y: readonly number[], weights: readonly number[], K: number, prob: readonly (readonly number[])[]): boolean;
