// Typed arrays in the place of arrays, where the generated lines of missing.ts do not reach (arguments whose types hold
// labels, null, data frames or objects): the functions read the same numbers from them as from arrays.
//
// Written for rStats.js, no ported code.
const isTyped = (v) => ArrayBuffer.isView(v) && !(v instanceof DataView);
/** A typed array, also as a row of an array, as a plain array; anything else as it is (null stays null) */
export function plainArrays(x) {
    if (Array.isArray(x))
        return x.some((v) => typeof v !== "number" && (isTyped(v) || Array.isArray(v))) ? x.map(plainArrays) : x;
    return isTyped(x) ? Array.from(x) : x;
}
/**
 * A column of a data frame: a Float64Array stays one (the data functions keep it), another typed array (Int32Array,
 * ...) becomes a Float64Array; anything else as it is
 */
export function float64Column(x) {
    return isTyped(x) && !(x instanceof Float64Array) ? Float64Array.from(x) : x;
}
/** A record of columns (covariates) with its typed columns as plain arrays; itself when there is none */
export function plainColumns(data) {
    if (typeof data !== "object" || data === null || Array.isArray(data) || ArrayBuffer.isView(data))
        return data;
    let out;
    for (const [k, v] of Object.entries(data))
        if (isTyped(v))
            (out ??= { ...data })[k] = Array.from(v);
    return (out ?? data);
}
/**
 * A matrix given as a matrix object of this library ({ rows, cols, values }, as the points of cmdscale): its values as
 * plain arrays (the names are not carried); anything else as it is
 */
export function matrixValues(x) {
    const t = x;
    if (typeof t !== "object" || t === null || Array.isArray(t) || t.rows === undefined || t.cols === undefined || !Array.isArray(t.values))
        return x;
    return t.values.every((r) => Array.isArray(r) || isTyped(r)) ? plainArrays(t.values) : x;
}
