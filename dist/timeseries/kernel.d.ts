/**
 * A smoothing kernel (R's tskernel): the coefficients k[0..m] of a symmetric kernel on -m..m, and its name.
 *
 * @category Time series
 */
export interface Kernel {
    /** The coefficients k[0], ..., k[m] (k[-i] = k[i]). */
    coef: number[];
    /** The half-width. */
    m: number;
    /** R's name, such as "Daniell(2)", "mDaniell(1,2)" or "unknown". */
    name: string;
}
/**
 * Options for {@link kernel}.
 *
 * @category Time series
 */
export interface KernelOptions {
    /** The half-width (a vector convolves the kernels of its elements: Daniell and modified Daniell only). Default `2`. */
    m?: number | readonly number[];
    /** The order of the Dirichlet (at least 0) and Fejer (at least 1) kernels (required for them). */
    r?: number;
    /** The name of a kernel given by its coefficients. Default `"unknown"`. */
    name?: string;
}
/**
 * A smoothing kernel: by name ("daniell", "modified.daniell", "dirichlet", "fejer") or by its coefficients k[0..m].
 * Equivalent to R's `kernel()`.
 *
 * @param coef Kernel name or its coefficient sequence.
 * @param options Kernel construction settings, including the half-width or order where required.
 * @example
 * ```ts
 * kernel("daniell", { m: 1 }); // { coef: [0.33333, 0.33333], m: 1, name: "Daniell(1)" }
 * kernel("modified.daniell", { m: [1, 1] }).coef; // [0.375, 0.25, 0.0625]
 * kernel([0.5, 0.25]).name; // "unknown"
 * ```
 *
 * @throws RangeError for coefficients that do not add to 1, an unknown name, an invalid m or r.
 * @category Time series
 */
export declare function kernel(coef: string | readonly number[], options?: KernelOptions): Kernel;
/**
 * The kernel's coefficient k[i] (k[-i] = k[i]; NaN outside -m..m; i truncated to an integer, as R). Not an R
 * function. R indexes a tskernel as `k[i]`.
 *
 * @param k Smoothing kernel whose coefficient is requested.
 * @param i Integer index of the coefficient, truncated toward zero.
 * @example
 * ```ts
 * kernelValue(kernel("modified.daniell", { m: 2 }), -2); // 0.125
 * ```
 *
 * @category Time series
 */
export declare function kernelValue(k: Kernel, i: number): number;
/**
 * The kernel's coefficients on -m..m. Not an R function. R writes `k[-m:m]`.
 *
 * @param k Smoothing kernel whose coefficients are returned.
 * @example
 * ```ts
 * kernelCoefficients(kernel("modified.daniell", { m: 1 })); // [0.25, 0.5, 0.25]
 * ```
 *
 * @category Time series
 */
export declare function kernelCoefficients(k: Kernel): number[];
/**
 * The equivalent degrees of freedom of a smoothing kernel, 2 / sum k[i]^2. Equivalent to R's `df.kernel()`.
 *
 * @param k Smoothing kernel whose equivalent degrees of freedom are calculated.
 * @example
 * ```ts
 * dfKernel(kernel("daniell", { m: 1 })); // 6
 * ```
 *
 * @category Time series
 */
export declare function dfKernel(k: Kernel): number;
/**
 * The bandwidth of a smoothing kernel, sqrt(sum (1/12 + i^2) k[i]) (Bloomfield, with a continuity correction). NaN when
 * the sum is negative (some Dirichlet kernels), as R (which also warns). Equivalent to R's `bandwidth.kernel()`.
 *
 * @param k Smoothing kernel whose bandwidth is calculated.
 * @example
 * ```ts
 * bandwidthKernel(kernel("daniell", { m: 1 })); // 0.86603
 * ```
 *
 * @category Time series
 */
export declare function bandwidthKernel(k: Kernel): number;
/**
 * Options for {@link kernapply}.
 *
 * @category Time series
 */
export interface KernapplyOptions {
    /** Wrap around the ends (n values; default `false`: the n - 2m values whose windows lie inside). */
    circular?: boolean;
}
/**
 * Smooths a series (or each column) with a kernel: r[i] = sum_j k[j] x[i + j], or convolves two kernels. Equivalent to
 * R's `kernapply()`. Without `circular` the result has n - 2m values (the window of the first is x[0..2m]); with it, n
 * values centred on each x[i]. The sums are direct: a missing value makes NaN only the values whose window holds it (R:
 * every value, through fft).
 *
 * @param x Numeric series, matrix-like columns, or a kernel to combine with `k`.
 * @param k Smoothing kernel applied to the series, or the second kernel to convolve.
 * @param options Whether to wrap the series around its ends when smoothing.
 * @example
 * ```ts
 * kernapply([3, 1, 4, 1, 5], kernel("daniell", { m: 1 })); // [2.6667, 2, 3.3333]
 * kernapply(kernel("daniell", { m: 1 }), kernel("daniell", { m: 1 })).coef; // [0.33333, 0.22222, 0.11111]
 * ```
 *
 * @throws RangeError when the series is shorter than the kernel (2m + 1), also with `circular`.
 * @category Time series
 */
export declare function kernapply(x: readonly number[], k: Kernel, options?: KernapplyOptions): number[];
export declare function kernapply(x: readonly (readonly number[])[], k: Kernel, options?: KernapplyOptions): number[][];
export declare function kernapply(x: Kernel, k: Kernel): Kernel;
