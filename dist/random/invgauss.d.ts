/**
 * n inverse Gaussian variates with means `mean[i]` and shapes `shape[i]` (λ; the variance is μ³/λ, the dispersion
 * 1/λ), one standard normal per variate first, then one uniform per variate. A mean or shape that is not positive and
 * finite gives NaN (and still consumes its random numbers, so that the stream does not depend on the values); an
 * infinite shape (dispersion 0) gives the mean.
 */
export declare function rinvgaussVector(mean: readonly number[], shape: readonly number[]): number[];
