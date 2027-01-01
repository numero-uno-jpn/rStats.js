/**
 * A complex vector: the real and imaginary parts.
 *
 * @category Time series
 */
export interface ComplexVector {
    /** The real parts. */
    re: number[];
    /** The imaginary parts. */
    im: number[];
}
/**
 * Options for {@link fft} and {@link mvfft}.
 *
 * @category Time series
 */
export interface FftOptions {
    /** The unnormalised inverse transform (the sign +, not divided by the length). Default `false`. */
    inverse?: boolean;
}
/**
 * The discrete Fourier transform y[h] = sum_k z[k] exp(-2 pi i k h / n) of a real or complex vector of any length (the
 * inverse with +, not divided by n). Equivalent to R's `fft()`. A vector only; agrees with R to 1e-12 relative (R's
 * error for a length with a large prime factor is about 1e-13; rStats.js's stays about 1e-15). A missing value makes
 * every value NaN (R leaves some values finite).
 *
 * @param z Real-valued input vector or complex vector to transform.
 * @param options Whether to compute the unnormalised inverse transform.
 * @example
 * ```ts
 * fft([1, 2, 3, 4]); // { re: [10, -2, -2, -2], im: [0, 2, 0, -2] }
 * fft(fft([1, 2, 3]), { inverse: true }).re; // [3, 6, 9]
 * ```
 *
 * @category Time series
 */
export declare function fft(z: readonly number[] | ComplexVector, options?: FftOptions): ComplexVector;
/**
 * The transform of each column (given as arrays, real or complex). Equivalent to R's `mvfft()`.
 *
 * @param columns Input vectors, one per column, to transform.
 * @param options Whether to compute the unnormalised inverse transform.
 * @example
 * ```ts
 * mvfft([[1, 4, 2], [8, 5, 7]]).map((c) => c.re[0]); // [7, 20]
 * ```
 *
 * @throws RangeError when the columns differ in length.
 * @category Time series
 */
export declare function mvfft(columns: readonly (readonly number[] | ComplexVector)[], options?: FftOptions): ComplexVector[];
/**
 * The smallest integer not less than n that is a product of powers of the factors. Equivalent to R's `nextn()`. Unlike R,
 * n must be a non-negative integer (R truncates 10.5 to 10 and returns 1 for negative n) and the factors integers of at
 * least 2, and the result is the true smallest product also for factors that are not coprime (R: nextn(91, c(2, 6)) is
 * 128, the smallest is 96). nextn(0) is 1, as R.
 *
 * @example
 * ```ts
 * nextn(7); // 8
 * nextn(91, [2, 6]); // 96
 * ```
 *
 * @throws RangeError for a negative or non-integer n, or invalid factors.
 * @param n Non-negative integer whose next admissible transform length is requested.
 * @param factors Allowed integer factors (each at least 2) of the resulting length.
 * @category Time series
 */
export declare function nextn(n: number, factors?: readonly number[]): number;
/**
 * Options for {@link convolve}.
 *
 * @category Time series
 */
export interface ConvolveOptions {
    /** R's conj: `true` (default) correlates (the second sequence conjugated in the frequency domain), `false` convolves. */
    conj?: boolean;
    /** `"circular"` (default; equal lengths), `"open"` (length n + m - 1) or `"filter"` (the middle n - m + 1 values of open). */
    type?: "circular" | "open" | "filter";
}
/**
 * R's convolve: with the default conj, the correlation r[k] = sum_j x[(j + k) mod n] y[j] ("circular"), of the
 * zero-padded sequences ("open": x preceded by m - 1 zeros, y followed by n - 1), or its middle part ("filter", a
 * weighted running sum without reversing y). The usual convolution is `convolve(x, [...y].reverse(), { type: "open" })`
 * (or conj false for "circular"). Equivalent to R's `convolve()`. The sums are direct (exact zeros stay zero; R's values
 * come through fft, with errors about 1e-15) and for long inputs through fft. Unlike R, "filter" returns the middle
 * n - m + 1 values also for m = 1 and n = m (R drops values there) and is an error when y is longer than x (R returns an
 * empty vector).
 *
 * @param x First input sequence.
 * @param y Second input sequence.
 * @param options Correlation or convolution mode and output type.
 * @example
 * ```ts
 * convolve([1, 2, 3, 4, 5], [1, 2, 0, 0, 3]); // [20, 11, 17, 23, 19]
 * convolve([1, 2, 3, 4, 5], [-1, 0, 1], { type: "open" }); // [1, 2, 2, 2, 2, -4, -5]
 * convolve([1, 2, 3, 4, 5, 6], [1, 1], { type: "filter" }); // [3, 5, 7, 9, 11]
 * ```
 *
 * @throws RangeError for unequal lengths with "circular", an empty x or y with "open" or "filter", or y longer than x with
 *   "filter".
 * @category Time series
 */
export declare function convolve(x: readonly number[], y: readonly number[], options?: ConvolveOptions): number[];
