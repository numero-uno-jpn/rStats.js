// The mark of a data frame that holds the user's data (read from a file, built from rows, reshaped, merged): format()
// shows its column names as they are, neither translated nor split into words, since they are the data's names and not
// properties of a result (a column "df" is not the degrees of freedom). A non-enumerable property under a registered
// symbol, so that it survives in another copy of the library, and toEqual, JSON and Object.keys do not see it.
// Written for rStats.js (no ported code).
/** The registered symbol of the mark */
export const DATA_MARK = Symbol.for("rstats.js:data");
/** Marks `x` as the user's data (in place) and returns it */
export function markData(x) {
    if (typeof x === "object" && x !== null && Object.isExtensible(x) && !Object.hasOwn(x, DATA_MARK)) {
        Object.defineProperty(x, DATA_MARK, { value: true, enumerable: false });
    }
    return x;
}
/** Whether `x` carries the mark */
export function isMarkedData(x) {
    return typeof x === "object" && x !== null && x[DATA_MARK] === true;
}
