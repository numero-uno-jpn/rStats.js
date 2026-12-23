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
