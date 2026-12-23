// The shape of the `newmods` of predictRma and predictRmaMv: a vector or a matrix (rows) of numbers. Anything else
// gave empty results or an internal TypeError (1.49.2, experiments/review2/cross/joints-1.md R2-5).
//
// Written for rStats.js (no ported code).

const isRow = (v: unknown): boolean => (Array.isArray(v) || ArrayBuffer.isView(v)) && Array.from(v as ArrayLike<unknown>).every((x) => typeof x === "number");

/** Throws unless newmods is a non-empty array of numbers or of rows of numbers */
export function checkNewmods(fn: string, newmods: unknown): void {
  const list = Array.isArray(newmods) || ArrayBuffer.isView(newmods) ? Array.from(newmods as ArrayLike<unknown>) : [];
  if (list.length === 0 || !(list.every((v) => typeof v === "number") || list.every(isRow))) {
    throw new TypeError(`${fn}: 'newmods' must be a non-empty array of numbers or an array of rows of numbers (one column per moderator)`);
  }
}

/**
 * Throws where a fit dropped redundant moderators and a row of newmods has as many values as the model has coefficients,
 * its first not the intercept's 1: a row with the values of the columns dropped too, whose first moderator would be
 * taken for the intercept (metafor does: experiments/fix1492/J10/03-metafor.txt)
 */
export function checkDroppedColumns(fn: string, rows: readonly (readonly number[])[], hasIntercept: boolean, warnings: readonly string[]): void {
  if (hasIntercept && warnings.includes("Redundant predictors dropped from the model.") && rows.some((r) => r[0] !== 1)) {
    throw new RangeError(`${fn}: the model dropped redundant moderators, and 'newmods' has a value for them: give the moderators kept only`);
  }
}
