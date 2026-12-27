/** A typed array, also as a row of an array, as a plain array; anything else as it is (null stays null) */
export declare function plainArrays<T>(x: T): T;
/**
 * A column of a data frame: a Float64Array stays one (the data functions keep it), another typed array (Int32Array,
 * ...) becomes a Float64Array; anything else as it is
 */
export declare function float64Column<T>(x: T): T;
/** A record of columns (covariates) with its typed columns as plain arrays; itself when there is none */
export declare function plainColumns<T>(data: T): T;
/**
 * A matrix given as a matrix object of this library ({ rows, cols, values }, as the points of cmdscale): its values as
 * plain arrays (the names are not carried); anything else as it is
 */
export declare function matrixValues<T>(x: T): T;
