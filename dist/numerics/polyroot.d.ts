/**
 * The (complex) roots of the polynomial z[0] + z[1] x + ... + z[n] x^n. Equivalent to R's `polyroot()`. Returns the real
 * and imaginary parts, sorted by increasing modulus (R returns its algorithm's order, roughly the same); roots of a
 * zero constant term are exact zeros, trailing zero coefficients are dropped. A multiple root (to the rounding of the
 * coefficients) comes as equal copies, as R gives its centre: `polyroot([1, -1.8, 0.81])` is 1/0.9 twice, and two
 * roots closer than about 2e-7 of their size are such a double root.
 *
 * @param z The polynomial coefficients in increasing order of power, from the constant term through the highest-degree term.
 * @example
 * ```ts
 * polyroot([6, -5, 1]); // { re: [2, 3], im: [0, 0] }
 * polyroot([1, 0, 1]).im; // [-1, 1]
 * ```
 *
 * @throws RangeError for a missing or infinite coefficient ("invalid polynomial coefficient").
 * @category Numerical methods
 */
export declare function polyroot(z: readonly number[]): {
    /** The real parts of the roots. */
    re: number[];
    /** The imaginary parts of the roots. */
    im: number[];
};
