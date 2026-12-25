/**
 * The numbers of an argument as the functions read them. `x` itself when it is not an array or holds no null, undefined
 * or typed array, also inside nested arrays (a matrix as an array of rows); else a copy with null and undefined as NaN.
 * A typed array (Float64Array, Int32Array, ...), alone or as a row, becomes a plain array: code that maps, flattens or
 * tests with Array.isArray would give another result for it.
 */
export declare function naNumbers<T>(x: T): T;
/**
 * The first argument of a vectorised function (a number or an array): as naNumbers, but a Float64Array stays one and
 * another typed array becomes a Float64Array (its `map` would truncate the results to integers), since such a function
 * gives a Float64Array for a typed array
 */
export declare function naVectorized<T>(x: T): T;
/**
 * The numbers of new data (a vector or a matrix of rows of the fit's numeric predictors, after naNumbers): every ""
 * is a missing value, also where no value stands beside it, as the fit says that the column is numeric (naNumbers
 * leaves an array of nothing but "", which could be of labels; as numbers, "" times a coefficient is 0 and the
 * prediction was the intercept). `x` itself when there is no "", and whatever is not an array (a data frame)
 */
export declare function naCells<T>(x: T): T;
/** `options` with the numbers of new data under `keys` through naCells; `options` itself when nothing changes */
export declare function naCellOptions<T extends object>(options: T, keys: readonly (keyof T)[]): T;
/** NaN for null, `x` otherwise (undefined stays undefined: it means the default) */
export declare function naNumber<T>(x: T): T;
/**
 * `options` itself when it is not a plain object or none of `keys` holds a value that naNumbers changes and none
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
/**
 * A value of a column of a data frame as a number: null, undefined and the empty string of an empty cell are missing
 * (NaN). Number() reads null and "" as 0
 */
export declare function cellNumber(v: unknown): number;
/**
 * The labels of an argument or of a column (groups, states, clusters, strata, blocks, factors): "" is a missing value,
 * NaN, only where the other values that are not missing include a number or a boolean and no string. An array with
 * other strings keeps "" as a label of its own, and so does an array of nothing but "" and missing values (null,
 * undefined, NaN): nothing in it says that the values are numbers. Nothing else is changed (null stays null), and `x` itself comes back when there is no such "". Nested arrays (several factors, a
 * matrix) are looked at row by row
 */
export declare function naLabels<T>(x: T): T;
/** `options` with the arrays of labels under `keys` through naLabels; `options` itself when nothing changes */
export declare function naLabelOptions<T>(options: T, keys: readonly string[]): T;
/**
 * The rows of a matrix given as an array of rows, or undefined when `x` holds no row (a vector). Any row tells that it
 * is a matrix, not the first one alone, and a row given as null (NaN after naNumbers) is a row of missing values
 */
export declare function matrixRows(x: ArrayLike<unknown>): number[][] | undefined;
