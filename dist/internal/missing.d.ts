/**
 * `x` itself when it is not an array (a number, a typed array, null or undefined) or holds no null or undefined
 * element, also inside nested arrays (a matrix as an array of rows); else a copy with those elements as NaN.
 */
export declare function naNumbers<T>(x: T): T;
/** NaN for null, `x` otherwise (undefined stays undefined: it means the default) */
export declare function naNumber<T>(x: T): T;
/**
 * `options` itself when it is not a plain object or none of `keys` holds an array with null or undefined in it and none
 * of `numberKeys` holds null; else a shallow copy with those arrays through naNumbers (the numeric arrays of an options
 * object: weights, start values) and those nulls as NaN (a number option given as null is a missing value, as R's NA,
 * not the default: dnorm(1, { mean: null }) is NaN; undefined still means the default).
 */
export declare function naOptions<T>(options: T, keys: readonly string[], numberKeys?: readonly string[]): T;
/**
 * Throws for a logical (`logical`) or string (`choice`) option given as null: R's NA there is an error ("missing value
 * where TRUE/FALSE needed", match.arg's "'arg' must be NULL or a character vector"), not the default; undefined still
 * means the default (1.44.3 V6: the post hoc tests took null as the default)
 */
export declare function rejectNullOptions(options: unknown, logical: readonly string[], choice?: readonly string[]): void;
