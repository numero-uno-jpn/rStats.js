/**
 * Options for {@link pbirthday} and {@link qbirthday}.
 *
 * @category Distributions
 */
export interface BirthdayOptions {
    /** The number of equally likely classes. Default `365`. */
    classes?: number;
    /** How many must share a class. Default `2`. */
    coincident?: number;
    /** For `coincident` >= 3, the exact probability instead of R's approximation. Default `false`. */
    exact?: boolean;
}
/**
 * The probability that among n people, `coincident` or more fall in the same of `classes` equally likely classes (the
 * birthday problem). Equivalent to R's `pbirthday()`. Exact for 2 coincident, Diaconis and Mosteller's approximation
 * for more (as R), or exact for any number with `exact: true`.
 *
 * @example
 * ```ts
 * pbirthday(23); // 0.50730
 * pbirthday(23, { coincident: 3 }); // 0.014415 (R's approximation)
 * ```
 *
 * @category Distributions
 */
export declare function pbirthday(n: number, options?: BirthdayOptions): number;
/**
 * The smallest number of people for a probability of at least `prob` that `coincident` or more share one of `classes`
 * equally likely classes. Equivalent to R's `qbirthday()`. The smallest n with pbirthday(n) >= prob.
 *
 * @example
 * ```ts
 * qbirthday(0.5); // 23
 * qbirthday(0.5, { coincident: 3 }); // 88
 * ```
 *
 * @throws RangeError for a probability outside [0, 1].
 * @category Distributions
 */
export declare function qbirthday(prob?: number, options?: BirthdayOptions): number;
