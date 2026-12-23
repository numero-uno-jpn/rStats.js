// The shape of the `newmods` of predictRma and predictRmaMv: a vector or a matrix (rows) of numbers. Anything else
// gave empty results or an internal TypeError (1.49.2, experiments/review2/cross/joints-1.md R2-5).
//
// Written for rStats.js (no ported code).

import { designBasis } from "../models/designBasis.js";
import { solveUpper } from "../models/mixedBasis.js";

const isRow = (v: unknown): boolean => (Array.isArray(v) || ArrayBuffer.isView(v)) && Array.from(v as ArrayLike<unknown>).every((x) => typeof x === "number");

/** Throws unless newmods is a non-empty array of numbers or of rows of numbers */
export function checkNewmods(fn: string, newmods: unknown): void {
  const list = Array.isArray(newmods) || ArrayBuffer.isView(newmods) ? Array.from(newmods as ArrayLike<unknown>) : [];
  if (list.length === 0 || !(list.every((v) => typeof v === "number") || list.every(isRow))) {
    throw new TypeError(`${fn}: 'newmods' must be a non-empty array of numbers or an array of rows of numbers (one column per moderator)`);
  }
}

/**
 * The columns of the moderators as they were given, kept with a fit whose coefficients are not one for each of them in
 * the same order: an own column of 1 was taken to the front as the intercept, or redundant columns were dropped.
 *
 * @category Meta-analysis
 */
export interface GivenModerators {
  /** The names of the columns given, in their order ("column 1", ... where they had none). */
  names: string[];
  /** For each coefficient the 0-based position of its column among those given; -1 for an intercept the model added. */
  source: number[];
  /** The columns dropped as redundant: the position, and the coefficients that give the column from those kept. */
  dropped: { column: number; from: number[] }[];
}

/**
 * The record of a design whose columns are `keep` of `full` (rows of the columns as arranged for the fit, `source` their
 * positions among those given); undefined where the coefficients are the columns given, in order
 */
export function givenModerators(names: string[], full: readonly (readonly number[])[], source: readonly number[], keep: readonly number[]): GivenModerators | undefined {
  const inOrder = source.every((v, j) => j === 0 || v > source[j - 1]!);
  if (inOrder && keep.length === source.length) return undefined;
  const rows = full.filter((r) => r.every(Number.isFinite));
  // (columns of the size of 1: the basis sums their squares)
  const size = source.map((_, j) => rows.reduce((m, r) => Math.max(m, Math.abs(r[j]!)), 0) || 1);
  const basis = designBasis(rows.map((r) => keep.map((j) => r[j]! / size[j]!)));
  const dropped = source.flatMap((column, j) => {
    // (a second constant beside the intercept that the model added is a column given; the intercept itself never is dropped)
    if (keep.includes(j) || column < 0) return [];
    // (a coefficient of rounding is 0: a value of 0 has no other terms to be compared with)
    const q = keep.map((_, a) => rows.reduce((s, r, i) => s + (basis.q[i]![a]! * r[j]!) / rows.length, 0));
    return [{ column, from: solveUpper(basis.r, q).map((c, a) => (Math.abs(c) < 1e-10 * size[j]! ? 0 : c / size[keep[a]!]!)) }];
  });
  return { names, source: keep.map((j) => source[j]!), dropped };
}

/** The row of the model matrix of a row of values of all the columns given; undefined if it cannot be one of them */
function fromGiven(row: readonly number[], given: GivenModerators): number[] | undefined {
  const x = given.source.map((j) => (j < 0 ? 1 : row[j]!));
  const redundant = given.dropped.every(({ column, from }) => {
    const terms = from.map((c, a) => c * x[a]!), value = row[column]!;
    // (a missing value is no disagreement: the prediction is missing where it is needed)
    return !(Math.abs(value - terms.reduce((s, t) => s + t, 0)) > 1e-6 * terms.reduce((s, t) => s + Math.abs(t), Math.abs(value)));
  });
  return redundant ? x : undefined;
}

/**
 * The rows of the model matrix that `newmods` stands for, in a fit with a {@link GivenModerators} record. A row with a
 * value for every column given is read in their order; one with a value for each moderator the model kept (with or
 * without a 1 in front) as those. A row that is neither is an error: metafor reads it in the order of the coefficients
 * (experiments/fix1492/J10/03-metafor.txt, 04-order-names.txt)
 */
export function rowsOfGiven(fn: string, newmods: readonly number[] | readonly (readonly number[])[], given: GivenModerators, hasIntercept: boolean): number[][] {
  const width = given.names.length;
  // (in a fit of an own column of 1 the intercept is one of the columns given)
  const ownConstant = hasIntercept && given.source[0]! >= 0 ? given.source[0]! : -1;
  const keptNames = given.source.slice(hasIntercept ? 1 : 0).map((j) => given.names[j]!);
  const all = given.names.join(", "), kept = keptNames.join(", ");
  const fail = (why: string): RangeError =>
    new RangeError(`${fn}: ${why}. Give rows with one value for each column of the moderators given (${all})${kept === all || kept === "" ? "" : `, or for each moderator the model kept (${kept})`}`);
  const own = (row: readonly number[]): number[] | undefined => (ownConstant >= 0 && row[ownConstant] !== 1 ? undefined : fromGiven(row, given));
  if (typeof newmods[0] === "number") {
    const values = newmods as readonly number[];
    // a vector is one row, or one value per prediction where the model kept one moderator; there too it is one row if it
    // can be one of the columns given (as many values, in agreement with the redundancy; with a missing value nothing
    // shows that it is one)
    if (keptNames.length !== 1) return rowsOfGiven(fn, [values], given, hasIntercept);
    const row = values.length === width && width > 1 && values.every((v) => Number.isFinite(v)) ? own(values) : undefined;
    if (row !== undefined) return [row];
    return values.map((v) => (hasIntercept ? [1, v] : [v]));
  }
  return (newmods as readonly (readonly number[])[]).map((row) => {
    if (row.length === width) {
      const x = own(row);
      if (x !== undefined) return x;
      throw fail(ownConstant >= 0 && row[ownConstant] !== 1 ? `a row of 'newmods' does not have 1 in the place of the constant column (${given.names[ownConstant]!})` : "a row of 'newmods' does not agree with the redundancy of the columns given (the model dropped a moderator that the others determine)");
    }
    if (row.length === keptNames.length) return hasIntercept ? [1, ...row] : row.slice();
    if (hasIntercept && row.length === keptNames.length + 1 && row[0] === 1) return row.slice();
    // (all the columns given behind the 1 of the intercept the model added)
    const x = hasIntercept && ownConstant < 0 && row.length === width + 1 && row[0] === 1 ? own(row.slice(1)) : undefined;
    if (x === undefined) throw fail(`'newmods' has a row of ${row.length} value${row.length === 1 ? "" : "s"}`);
    return x;
  });
}
